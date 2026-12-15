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

from .const import CONF_MIRROR_TARGETS, DOMAIN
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
        return None

    from homeassistant.components import persistent_notification as pn  # lazy: needs HA

    async def _forward(notification_id: str, data: dict[str, Any]) -> None:
        runtime = hass.data.get(DOMAIN, {}).get(entry.entry_id) or {}
        client = runtime.get("client")
        registry = registry_for(hass, entry.entry_id)
        if client is None or registry is None or not client.connected:
            _LOGGER.debug("notification %s not mirrored: bridge not connected", notification_id)
            return
        text = format_notification(data.get("title"), data.get("message"))
        for alias in aliases:
            target = registry.get(alias)
            if target is None:
                continue
            try:
                await send_with_auto_mentions(client, target.chat_ref, text)
            except SimplexWsError as err:
                _LOGGER.warning("Could not mirror notification to %s: %s", alias, err)

    def _on_change(update_type: Any, notifications: dict[str, dict[str, Any]]) -> None:
        if str(getattr(update_type, "value", update_type)) != "added":
            return
        for notification_id, data in notifications.items():
            # Never forward our own notifications: a down bridge would otherwise loop.
            if str(notification_id).startswith(DOMAIN):
                continue
            hass.async_create_task(_forward(notification_id, data))

    return pn.async_register_callback(hass, _on_change)
