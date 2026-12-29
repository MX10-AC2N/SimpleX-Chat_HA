"""Chat commands: `/stop_chauffage` sent from SimpleX runs a Home Assistant service.

The administrator defines the commands in the *Commands* section of the
dashboard. A command only runs when

* the message comes from a **direct contact** that the command allows,
* the text is exactly `/command` (optionally followed by words, ignored),
* the message is recent (an old message replayed after a reconnection is ignored).

`/aide` (or `/help`) answers with the commands the sender may use.
"""

from __future__ import annotations

import asyncio
import json
import logging
import re
import time
import uuid
from datetime import datetime, timezone
from typing import Any, Callable

from homeassistant.core import callback

from .const import DOMAIN, EVENT_MESSAGE_RECEIVED
from .notifications import send_with_auto_mentions
from .websocket_client import SimplexWsError

_LOGGER = logging.getLogger(__name__)

_INVISIBLE = {c: None for c in (0x200B, 0x200C, 0x200D, 0x2060, 0xFEFF)}
_SLUG = re.compile(r"^[a-z0-9_]{1,32}$")
_SERVICE = re.compile(r"^[a-z_]+\.[a-z0-9_]+$")
_CHAT_REF = re.compile(r"^@\d+$")
MAX_AGE_SECONDS = 300
DEBOUNCE_SECONDS = 2.0
CALL_TIMEOUT = 25.0
HELP_WORDS = ("aide", "help")


def clean_command(raw: dict[str, Any], command_id: str | None = None) -> dict[str, Any]:
    """Validated copy of a command coming from the dashboard (raises ValueError)."""
    slug = str(raw.get("command") or "").strip().lstrip("/").lower()
    if not _SLUG.match(slug):
        raise ValueError("the command may only contain a-z, 0-9 and _ (32 max)")
    if slug in HELP_WORDS:
        raise ValueError(f"/{slug} is reserved")
    service = str(raw.get("service") or "").strip().lower()
    if not _SERVICE.match(service):
        raise ValueError("choose a service such as climate.set_hvac_mode")
    allowed = [a for a in dict.fromkeys(raw.get("allowed") or []) if _CHAT_REF.match(str(a))]
    if not allowed:
        raise ValueError("choose at least one contact allowed to use it")
    entity = raw.get("entity_id") or ""
    if isinstance(entity, list):
        entity = ",".join(str(e).strip() for e in entity if str(e).strip())
    data_raw = raw.get("data") or ""
    if isinstance(data_raw, dict):
        data_raw = json.dumps(data_raw)
    data_raw = str(data_raw).strip()
    if data_raw:
        try:
            parsed = json.loads(data_raw)
        except ValueError as err:
            raise ValueError(f"the data must be valid JSON ({err})") from err
        if not isinstance(parsed, dict):
            raise ValueError("the data must be a JSON object, e.g. {\"hvac_mode\": \"off\"}")
    return {
        "id": command_id or str(raw.get("id") or uuid.uuid4().hex[:8]),
        "command": slug,
        "description": str(raw.get("description") or "").strip()[:120],
        "enabled": bool(raw.get("enabled", True)),
        "service": service,
        "entity_id": str(entity).strip()[:500],
        "data": data_raw[:2000],
        "reply": str(raw.get("reply") or "").strip()[:500],
        "allowed": allowed,
    }


def parse_command(text: str) -> str | None:
    """`/Stop_Chauffage now` -> `stop_chauffage`; anything else -> None."""
    text = (text or "").translate(_INVISIBLE).replace("\u00a0", " ").replace("／", "/").strip()
    if not text.startswith("/") or len(text) < 2 or text[1].isspace():
        return None
    word = text[1:].split(None, 1)[0].lower()
    return word if _SLUG.match(word) else None


def service_payload(command: dict[str, Any]) -> tuple[str, str, dict[str, Any]]:
    domain, service = command["service"].split(".", 1)
    data: dict[str, Any] = json.loads(command["data"]) if command.get("data") else {}
    entities = [e.strip() for e in (command.get("entity_id") or "").split(",") if e.strip()]
    if entities:
        data["entity_id"] = entities if len(entities) > 1 else entities[0]
    return domain, service, data


def help_text(commands: list[dict[str, Any]], chat_ref: str) -> str:
    lines = [
        f"/{c['command']}" + (f" — {c['description']}" if c["description"] else "")
        for c in commands
        if c["enabled"] and chat_ref in c["allowed"]
    ]
    return "🤖 *Commandes*\n" + "\n".join(lines) if lines else "🤖 Aucune commande disponible."


def is_fresh(timestamp: Any, now: float | None = None) -> bool:
    """False for a message older than MAX_AGE_SECONDS (unreadable dates count as fresh)."""
    if not timestamp:
        return True
    try:
        ts = datetime.fromisoformat(str(timestamp).replace("Z", "+00:00"))
        if ts.tzinfo is None:
            ts = ts.replace(tzinfo=timezone.utc)
    except ValueError:
        return True
    return (now if now is not None else time.time()) - ts.timestamp() <= MAX_AGE_SECONDS


async def async_run_command(hass: Any, command: dict[str, Any]) -> str:
    """Execute the service; return the text to answer with. Never raises."""
    try:
        domain, service, data = service_payload(command)
        if not hass.services.has_service(domain, service):
            return f"❌ Service {command['service']} introuvable"
        await asyncio.wait_for(
            hass.services.async_call(domain, service, data, blocking=True), CALL_TIMEOUT
        )
    except asyncio.TimeoutError:
        _LOGGER.warning("Command /%s timed out", command["command"])
        return f"❌ /{command['command']} : délai dépassé ({int(CALL_TIMEOUT)} s)"
    except Exception as err:  # noqa: BLE001 - any failure is reported in the chat
        _LOGGER.warning("Command /%s failed: %s", command["command"], err)
        return f"❌ /{command['command']} : {err}"
    return command.get("reply") or f"✅ /{command['command']}"


def async_setup_commands(hass: Any, entry: Any, store: Any) -> Callable[[], None]:
    eid = entry.entry_id
    last_run: dict[tuple[str, str], float] = {}

    async def _answer(chat_ref: str, text: str) -> None:
        runtime = hass.data.get(DOMAIN, {}).get(eid) or {}
        client = runtime.get("client")
        if client is None:
            _log("réponse", "impossible : client SimpleX indisponible", False)
            return
        try:
            await send_with_auto_mentions(client, chat_ref, text)
        except SimplexWsError as err:
            _LOGGER.warning("Could not answer %s: %s", chat_ref, err)
            _log("réponse", f"échec d'envoi à {chat_ref} : {err}", False)

    def _log(label: str, outcome: str, ok: bool | None = None) -> None:
        record = getattr(store, "record", None)
        if record is not None:
            record("command", label, outcome, ok=ok)

    async def _handle(chat_ref: str, word: str) -> None:
        commands = store.commands(eid)
        if word in HELP_WORDS:
            if any(chat_ref in c["allowed"] for c in commands):
                await _answer(chat_ref, help_text(commands, chat_ref))
                _log(f"/{word}", "liste envoyée", True)
            else:
                _log(f"/{word}", f"ignorée : aucune commande autorisée pour {chat_ref}", False)
            return
        command = next((c for c in commands if c["command"] == word), None)
        if command is None:
            known = ", ".join(f"/{c['command']}" for c in commands) or "aucune"
            _log(f"/{word}", f"ignorée : commande inconnue (définies : {known})", False)
            return
        if not command["enabled"]:
            _log(f"/{word}", "ignorée : commande désactivée", False)
            return
        if chat_ref not in command["allowed"]:
            _log(
                f"/{word}",
                f"ignorée : {chat_ref} n'est pas autorisé (autorisés : {', '.join(command['allowed'])})",
                False,
            )
            return
        _LOGGER.info("Running command /%s requested by %s", word, chat_ref)
        reply = await async_run_command(hass, command)
        _log(f"/{word}", f"{command['service']} → {reply}", not reply.startswith("❌"))
        await _answer(chat_ref, reply)

    @callback
    def _on_message(event: Any) -> None:
        d = event.data
        if d.get("entry_id") != eid or d.get("direction") != "incoming":
            return
        raw_text = d.get("text") or ""
        word = parse_command(raw_text)
        chat_ref = str(d.get("chat_ref") or "")
        if word is None:
            if raw_text.strip().startswith(("/", "／")):
                _log("reçu", f"{chat_ref} : {raw_text.strip()[:60]!r} n'est pas une commande valide (lettres, chiffres, _ seulement)", False)
            return
        _LOGGER.info("Chat command /%s received from %s (%s)", word, chat_ref, d.get("type"))
        _log(f"/{word}", f"reçue de {chat_ref} ({d.get('type')})", None)
        if d.get("type") == "group" or not _CHAT_REF.match(chat_ref):
            _log(f"/{word}", f"ignorée : seuls les contacts directs sont acceptés ({chat_ref})", False)
            return
        if not is_fresh(d.get("timestamp")):
            _log(f"/{word}", "ignorée : message trop ancien (> 5 min)", False)
            return
        now = time.monotonic()
        if now - last_run.get((chat_ref, word), -1e9) < DEBOUNCE_SECONDS:
            return
        last_run[(chat_ref, word)] = now
        hass.async_create_task(_handle(chat_ref, word))

    return hass.bus.async_listen(EVENT_MESSAGE_RECEIVED, _on_message)
