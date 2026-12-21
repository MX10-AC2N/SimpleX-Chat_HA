"""Notification helpers: `@name` auto-mentions and the persistent-notification mirror.

* `send_with_auto_mentions` — a notification written as ``"@Paul the door is open"``
  to a group really mentions Paul (SimpleX mention, push notification for him)
  without the caller having to build the `mentions` map.
* `format_notification` / `service_notification` — the SimpleX text for a bell
  notification or a `notify.*` call. Which events go to which chats is decided
  by the rules in `rules.py` (*Notifications* tab of the dashboard).
"""

from __future__ import annotations

import logging
import re
from typing import Any

from .const import DOMAIN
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
