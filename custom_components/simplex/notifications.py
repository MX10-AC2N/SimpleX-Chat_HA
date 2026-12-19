"""Notification helpers: `@name` auto-mentions and the persistent-notification mirror.

* `send_with_auto_mentions` — a notification written as ``"@Paul the door is open"``
  to a group really mentions Paul (SimpleX mention, push notification for him)
  without the caller having to build the `mentions` map.
* `async_setup_mirror` — forwards Home Assistant's own notifications (the bell
  in the sidebar, `notify.persistent_notification`, system repairs...) to the
  SimpleX chats chosen in *Configure → Notifications*.
"""

from __future__ import annotations

import logging
import re
from typing import Any, Callable

from .const import CONF_MIRROR_SERVICES, CONF_MIRROR_TARGETS, DOMAIN
from .targets import registry_for
from .websocket_client import SimplexWsError

_LOGGER = logging.getLogger(__name__)

# `@name` or `@'name with spaces'`, as SimpleX writes mentions.
_MENTION = re.compile(r"(?<![\w@])@(?:'([^']+)'|([^\s@'.,;:!?()]+))")
_MAX_MIRROR_LENGTH = 4000


def mention_candidates(text: str) -> list[str]:
    """Names written as `@name` / `@'name'` in `text`, in order, without duplicates."""
    seen: list[str] = []
    for match in _MENTION.finditer(text):
        name = (match.group(1) or match.group(2) or "").strip()
        if name and name not in seen:
            seen.append(name)
    return seen


def format_notification(title: str | None, message: str | None) -> str:
    """`🔔 *Title*` + message, as one SimpleX text (markdown bold is `*...*`)."""
    title = (title or "").replace("*", "").strip()
    body = (message or "").strip()
    text = f"🔔 *{title}*\n{body}" if title and body else f"🔔 {title or body}"
    if len(text) > _MAX_MIRROR_LENGTH:
        text = text[: _MAX_MIRROR_LENGTH - 1] + "…"
    return text


# mobile_app "commands" travel through notify.mobile_app_* as a message: never text for a human.
_COMMAND_MESSAGES = {
    "clear_notification",
    "request_location_update",
    "remove_channel",
    "TTS",
}


def service_notification(domain: str, service: str, data: dict[str, Any]) -> str | None:
    """The SimpleX text for a `notify.*` service call, or None when it must not be mirrored.

    Covers `notify.mobile_app_*`, `notify.notify`, `notify.send_message`...
    Skipped: our own services (no loops), `persistent_notification` (already
    handled by the bell mirror) and mobile_app commands such as
    `clear_notification`.
    """
    if domain != "notify" or service == "persistent_notification" or service.startswith(DOMAIN):
        return None
    entity_ids = data.get("entity_id")
    if isinstance(entity_ids, str):
        entity_ids = [entity_ids]
    if any(str(e).startswith(f"notify.{DOMAIN}") for e in entity_ids or []):
        return None
    message = data.get("message")
    if not isinstance(message, str) or not message.strip():
        return None
    if message in _COMMAND_MESSAGES or message.startswith("command_"):
        return None
    return format_notification(data.get("title"), message)


async def send_with_auto_mentions(client: Any, chat_ref: str, text: str) -> None:
    """Send `text`; in a group, turn `@member` tokens that match a member into mentions.

    A notification must never fail because of a mention: any name that is not a
    unique member is left as plain text, and if the member lookup fails the
    message goes out unchanged.
    """
    if chat_ref.startswith("#"):
        names = mention_candidates(text)
        if names:
            try:
                group_id = int(chat_ref[1:])
                members = await client.list_group_members(group_id)
                known = {
                    n: 0
                    for m in members
                    for n in (m.get("localDisplayName"), (m.get("memberProfile") or {}).get("displayName"))
                    if n
                }
                real = [n for n in names if n in known]
                if real:
                    new_text, mentions = await client.prepare_mentions(group_id, text, real)
                    await client.send_text(chat_ref, new_text, mentions=mentions)
                    return
            except (SimplexWsError, ValueError) as err:
                _LOGGER.debug("auto-mention skipped (%s), sending plain text", err)
    await client.send_text(chat_ref, text)


async def async_setup_mirror(hass: Any, entry: Any) -> Callable[[], None] | None:
    """Mirror new HA notifications to the configured chats. Returns the unsubscribe."""
    aliases = list(entry.options.get(CONF_MIRROR_TARGETS) or [])
    if not aliases:
        _LOGGER.debug("Notification mirror is off (no chat selected in the options)")
        return None
    mirror_services = bool(entry.options.get(CONF_MIRROR_SERVICES, True))
    _LOGGER.info(
        "Mirroring Home Assistant notifications to %s (bell: yes, notify.* services: %s)",
        ", ".join(aliases),
        "yes" if mirror_services else "no",
    )

    from homeassistant.components import persistent_notification as pn  # lazy: needs HA

    async def _send_text(label: str, text: str) -> None:
        runtime = hass.data.get(DOMAIN, {}).get(entry.entry_id) or {}
        client = runtime.get("client")
        registry = registry_for(hass, entry.entry_id)
        if client is None or registry is None or not client.connected:
            _LOGGER.warning("Notification %s not mirrored to SimpleX: bridge not connected", label)
            return
        for alias in aliases:
            target = registry.get(alias)
            if target is None:
                _LOGGER.warning("Notification mirror: chat '%s' is not known any more (check the options)", alias)
                continue
            try:
                await send_with_auto_mentions(client, target.chat_ref, text)
            except SimplexWsError as err:
                _LOGGER.warning("Could not mirror notification to %s: %s", alias, err)

    async def _forward(notification_id: str, data: dict[str, Any]) -> None:
        await _send_text(notification_id, format_notification(data.get("title"), data.get("message")))

    def _on_service(event: Any) -> None:
        text = service_notification(
            event.data.get("domain", ""), event.data.get("service", ""), event.data.get("service_data") or {}
        )
        if text:
            hass.async_create_task(_send_text(f"{event.data.get('service')}", text))

    def _on_change(update_type: Any, notifications: dict[str, dict[str, Any]]) -> None:
        # "updated" matters: a notification re-created with the same id (automations,
        # repairs, "http-login"...) is reported by HA as an update, not as a new one.
        kind = str(getattr(update_type, "value", update_type))
        if kind not in ("added", "updated"):
            return
        for notification_id, data in notifications.items():
            # Never forward our own notifications: a down bridge would otherwise loop.
            if str(notification_id).startswith(DOMAIN):
                continue
            _LOGGER.debug("Mirroring persistent notification %s (%s)", notification_id, kind)
            hass.async_create_task(_forward(notification_id, data))

    unsub_bell = pn.async_register_callback(hass, _on_change)
    unsub_services = hass.bus.async_listen("call_service", _on_service) if mirror_services else None

    def _unsub() -> None:
        unsub_bell()
        if unsub_services is not None:
            unsub_services()

    return _unsub
