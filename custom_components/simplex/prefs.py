"""Per-conversation preferences kept on the Home Assistant side.

Pinned, muted and archived flags plus the text quick replies live in a HA
`Store` (`.storage/simplex.prefs`), so they are shared by every device that
opens the dashboard and do not depend on the SimpleX CLI.
"""

from __future__ import annotations

from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from .const import DOMAIN

STORAGE_KEY = f"{DOMAIN}.prefs"
STORAGE_VERSION = 1
DATA_KEY = f"{DOMAIN}_prefs"

MAX_REPLIES = 12
MAX_REPLY_LEN = 500
MAX_NAME_LEN = 40
FLAGS = ("pinned", "muted", "archived")


def _clean_replies(values: Any) -> list[str]:
    out: list[str] = []
    if not isinstance(values, list):
        return out
    for value in values:
        text = str(value).strip()[:MAX_REPLY_LEN]
        if text and text not in out:
            out.append(text)
        if len(out) >= MAX_REPLIES:
            break
    return out


class ConversationPrefs:
    """In-memory view of the stored preferences, keyed by chat_ref (`@1`, `#2`)."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._store: Store = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self._data: dict[str, dict[str, Any]] = {}

    async def async_load(self) -> None:
        stored = await self._store.async_load()
        if isinstance(stored, dict):
            self._data = {
                ref: {
                    **{flag: bool(p.get(flag)) for flag in FLAGS},
                    "replies": _clean_replies(p.get("replies")),
                    "display_name": str(p.get("display_name") or "").strip()[:MAX_NAME_LEN],
                }
                for ref, p in (stored.get("conversations") or {}).items()
                if isinstance(p, dict)
            }

    def get(self, chat_ref: str) -> dict[str, Any]:
        p = self._data.get(chat_ref) or {}
        return {
            "pinned": bool(p.get("pinned")),
            "muted": bool(p.get("muted")),
            "archived": bool(p.get("archived")),
            "replies": list(p.get("replies") or []),
            "display_name": str(p.get("display_name") or ""),
        }

    def all(self) -> dict[str, dict[str, Any]]:
        return {ref: self.get(ref) for ref in self._data}

    async def async_update(self, chat_ref: str, changes: dict[str, Any]) -> dict[str, Any]:
        p = self.get(chat_ref)
        for flag in FLAGS:
            if flag in changes:
                p[flag] = bool(changes[flag])
        if "replies" in changes:
            p["replies"] = _clean_replies(changes["replies"])
        if "display_name" in changes:
            p["display_name"] = str(changes["display_name"] or "").strip()[:MAX_NAME_LEN]
        if any(p[f] for f in FLAGS) or p["replies"] or p["display_name"]:
            self._data[chat_ref] = p
        else:
            self._data.pop(chat_ref, None)
        await self._store.async_save({"conversations": self._data})
        return p


async def async_get_prefs(hass: HomeAssistant) -> ConversationPrefs:
    """Return the shared (lazily loaded) preferences object."""
    prefs = hass.data.get(DATA_KEY)
    if prefs is None:
        prefs = ConversationPrefs(hass)
        await prefs.async_load()
        hass.data[DATA_KEY] = prefs
    return prefs
