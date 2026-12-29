"""Notification rules: which Home Assistant events are sent to which SimpleX chats.

A rule says *what* to forward (`source`), optionally filtered, and *where*
(`targets`, SimpleX chat refs such as `@3` or `#2`). Rules live in a HA `Store`
(`.storage/simplex.rules`) and are edited from the *Notifications* tab of the
messenger dashboard.

Sources
* `all`    — every Home Assistant notification: the sidebar bell **and** `notify.*` calls
* `bell`   — the sidebar bell only (`persistent_notification`, repairs…)
* `notify` — calls to `notify.*` services (mobile app, automations…) only
* `state`  — an entity changing state (door opened, alarm triggered…), or a numeric
  entity crossing a threshold (outside temperature below -6 °C)

The same store also keeps the *commands* (`/stop_chauffage` → a Home Assistant
service), see `commands.py`.
"""

from __future__ import annotations

import logging
import re
import time
from collections import deque
import uuid
from datetime import datetime, timedelta
from typing import Any, Callable

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store

from .const import CONF_MIRROR_SERVICES, CONF_MIRROR_TARGETS, DOMAIN
from .notifications import format_notification, send_with_auto_mentions, service_notification
from .targets import registry_for
from .websocket_client import SimplexWsError

_LOGGER = logging.getLogger(__name__)

STORAGE_KEY = f"{DOMAIN}.rules"
STORAGE_VERSION = 1
DATA_KEY = f"{DOMAIN}_rules"
SUMMARY_RUNNERS = f"{DOMAIN}_summary_runners"

SOURCES = ("all", "bell", "notify", "state")
MAX_RULES = 50
MAX_COMMANDS = 30
MAX_TEXT = 500
_CHAT_REF = re.compile(r"^[@#]\d+$")
_IGNORED_STATES = {"unknown", "unavailable", ""}
DEFAULT_STATE_TEXT = "🏠 {name}: {state}"
MAX_COOLDOWN = 1440
MAX_HELD = 30
_HHMM = re.compile(r"^([01]?\d|2[0-3]):([0-5]\d)$")


def parse_hhmm(value: Any) -> int | None:
    """`"22:30"` -> minutes since midnight; anything else -> None."""
    m = _HHMM.match(str(value or "").strip())
    return int(m.group(1)) * 60 + int(m.group(2)) if m else None


def in_quiet(rule: dict[str, Any], now: datetime) -> bool:
    """True when `now` falls in the rule's quiet hours (the window may cross midnight)."""
    start, end = parse_hhmm(rule.get("quiet_start")), parse_hhmm(rule.get("quiet_end"))
    if start is None or end is None or start == end:
        return False
    minute = now.hour * 60 + now.minute
    return start <= minute < end if start < end else minute >= start or minute < end


def digest_text(items: list[str]) -> str:
    if len(items) == 1:
        return f"🌙 {items[0]}"
    lines = "\n".join(f"• {i}" for i in items)
    return f"🌙 {len(items)} notifications pendant les heures calmes :\n{lines}"


def _now() -> datetime:
    try:
        from homeassistant.util import dt as dt_util  # noqa: PLC0415

        return dt_util.now()
    except Exception:  # noqa: BLE001 - tests / very old cores
        return datetime.now()


def clean_rule(raw: dict[str, Any], rule_id: str | None = None) -> dict[str, Any]:
    """Validated copy of a rule coming from the dashboard (raises ValueError)."""
    source = str(raw.get("source") or "all")
    if source not in SOURCES:
        raise ValueError(f"unknown source: {source}")
    targets = [t for t in dict.fromkeys(raw.get("targets") or []) if _CHAT_REF.match(str(t))]
    if not targets:
        raise ValueError("choose at least one chat")
    rule: dict[str, Any] = {
        "id": rule_id or str(raw.get("id") or uuid.uuid4().hex[:8]),
        "name": str(raw.get("name") or "").strip()[:80] or str(raw.get("entity_id") or "").strip() or "Notifications",
        "enabled": bool(raw.get("enabled", True)),
        "source": source,
        "contains": str(raw.get("contains") or "").strip()[:MAX_TEXT],
        "targets": targets,
        "entity_id": "",
        "to_state": "",
        "message": "",
        "mode": "change",
        "threshold": None,
        "quiet_start": "",
        "quiet_end": "",
        "quiet_mode": "hold",
        "urgent": bool(raw.get("urgent", False)),
        "cooldown": 0,
    }
    start, end = str(raw.get("quiet_start") or "").strip(), str(raw.get("quiet_end") or "").strip()
    if start or end:
        if parse_hhmm(start) is None or parse_hhmm(end) is None:
            raise ValueError("quiet hours need a start and an end such as 22:00 and 07:00")
        rule["quiet_start"], rule["quiet_end"] = start, end
        rule["quiet_mode"] = "drop" if raw.get("quiet_mode") == "drop" else "hold"
    try:
        rule["cooldown"] = max(0, min(MAX_COOLDOWN, int(raw.get("cooldown") or 0)))
    except (TypeError, ValueError):
        raise ValueError("the repeat delay must be a number of minutes") from None
    if source == "state":
        entity = str(raw.get("entity_id") or "").strip().lower()
        if not re.match(r"^[a-z_]+\.[a-z0-9_]+$", entity):
            raise ValueError("choose an entity")
        rule["entity_id"] = entity
        rule["to_state"] = str(raw.get("to_state") or "").strip()[:80]
        rule["message"] = str(raw.get("message") or "").strip()[:MAX_TEXT]
        mode = str(raw.get("mode") or "change")
        if mode not in ("change", "below", "above"):
            raise ValueError(f"unknown mode: {mode}")
        rule["mode"] = mode
        if mode != "change":
            try:
                rule["threshold"] = float(str(raw.get("threshold")).replace(",", "."))
            except (TypeError, ValueError):
                raise ValueError("enter a number for the threshold") from None
    return rule


def matches_text(rule: dict[str, Any], text: str) -> bool:
    needle = (rule.get("contains") or "").strip().lower()
    return not needle or needle in text.lower()


def bell_text(rule: dict[str, Any], data: dict[str, Any]) -> str | None:
    """Text to send for a bell notification, or None if the rule does not apply."""
    if not rule.get("enabled") or rule.get("source") not in ("all", "bell"):
        return None
    text = format_notification(data.get("title"), data.get("message"))
    return text if matches_text(rule, text) else None


def service_text(rule: dict[str, Any], domain: str, service: str, data: dict[str, Any]) -> str | None:
    if not rule.get("enabled") or rule.get("source") not in ("all", "notify"):
        return None
    text = service_notification(domain, service, data)
    return text if text and matches_text(rule, text) else None


def state_text(
    rule: dict[str, Any], entity_id: str, old: Any, new: Any, name: str
) -> str | None:
    """Text for a state change, or None (other entity, no real change, filtered out)."""
    if not rule.get("enabled") or rule.get("source") != "state" or rule.get("entity_id") != entity_id:
        return None
    if new is None or new in _IGNORED_STATES or new == old:
        return None
    mode = rule.get("mode") or "change"
    if mode == "change":
        to_state = rule.get("to_state")
        if to_state and str(new).lower() != to_state.lower():
            return None
    else:
        # Threshold: fire once when the value *crosses* it, not at every update.
        limit = rule.get("threshold")
        value, before = _number(new), _number(old)
        if limit is None or value is None:
            return None
        beyond = (lambda v: v < limit) if mode == "below" else (lambda v: v > limit)
        if not beyond(value) or (before is not None and beyond(before)):
            return None
    template = rule.get("message") or DEFAULT_STATE_TEXT
    values = {
        "name": name,
        "entity_id": entity_id,
        "state": new,
        "old": old if old is not None else "",
        "threshold": rule.get("threshold") if rule.get("threshold") is not None else "",
    }
    try:
        text = template.format_map(_Safe(values))
    except (ValueError, IndexError):
        text = template
    text = text[:4000]
    return text if matches_text(rule, text) else None


def _number(value: Any) -> float | None:
    try:
        return float(str(value).replace(",", "."))
    except (TypeError, ValueError):
        return None


class _Safe(dict):
    def __missing__(self, key: str) -> str:
        return "{" + key + "}"


class RulesStore:
    """Rules of every config entry, persisted in `.storage/simplex.rules`."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._store: Store = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self._data: dict[str, dict[str, Any]] = {}
        # Recent activity (not persisted): what the engine saw and what it did.
        self.log: deque[dict[str, Any]] = deque(maxlen=40)

    def record(self, kind: str, label: str, outcome: str, rule: str = "", ok: bool | None = None) -> dict[str, Any]:
        entry = {"ts": int(time.time()), "kind": kind, "label": str(label)[:80], "rule": rule, "outcome": outcome, "ok": ok}
        self.log.appendleft(entry)
        return entry

    async def async_load(self) -> None:
        stored = await self._store.async_load()
        if isinstance(stored, dict):
            self._data = {k: v for k, v in (stored.get("entries") or {}).items() if isinstance(v, dict)}

    async def _save(self) -> None:
        await self._store.async_save({"entries": self._data})

    def rules(self, entry_id: str) -> list[dict[str, Any]]:
        return list((self._data.get(entry_id) or {}).get("rules") or [])

    def commands(self, entry_id: str) -> list[dict[str, Any]]:
        return list((self._data.get(entry_id) or {}).get("commands") or [])

    def summaries(self, entry_id: str) -> list[dict[str, Any]]:
        return list((self._data.get(entry_id) or {}).get("summaries") or [])

    async def async_set_summaries(self, entry_id: str, items: list[dict[str, Any]]) -> None:
        from .summaries import MAX_SUMMARIES  # noqa: PLC0415

        entry = dict(self._data.get(entry_id) or {})
        entry["summaries"] = items[:MAX_SUMMARIES]
        entry.setdefault("rules", [])
        self._data[entry_id] = entry
        await self._save()

    async def async_upsert_summary(self, entry_id: str, raw: dict[str, Any]) -> dict[str, Any]:
        from .summaries import MAX_SUMMARIES, clean_summary  # noqa: PLC0415

        items = self.summaries(entry_id)
        existing = next((i for i in items if i["id"] == raw.get("id")), None)
        item = clean_summary(raw, existing["id"] if existing else None, existing.get("last", "") if existing else "")
        if existing:
            items = [item if i["id"] == item["id"] else i for i in items]
        else:
            if len(items) >= MAX_SUMMARIES:
                raise ValueError("too many summaries")
            items.append(item)
        await self.async_set_summaries(entry_id, items)
        return item

    async def async_delete_summary(self, entry_id: str, summary_id: str) -> None:
        await self.async_set_summaries(entry_id, [i for i in self.summaries(entry_id) if i["id"] != summary_id])

    async def async_mark_summary_sent(self, entry_id: str, summary_id: str, day: str) -> None:
        await self.async_set_summaries(
            entry_id, [{**i, "last": day} if i["id"] == summary_id else i for i in self.summaries(entry_id)]
        )

    async def async_set_commands(self, entry_id: str, commands: list[dict[str, Any]]) -> None:
        entry = dict(self._data.get(entry_id) or {})
        entry["commands"] = commands[:MAX_COMMANDS]
        entry.setdefault("rules", [])
        self._data[entry_id] = entry
        await self._save()

    async def async_upsert_command(self, entry_id: str, raw: dict[str, Any]) -> dict[str, Any]:
        from .commands import clean_command  # noqa: PLC0415

        cmds = self.commands(entry_id)
        existing_id = raw.get("id")
        cmd = clean_command(raw, existing_id if any(c["id"] == existing_id for c in cmds) else None)
        if any(c["id"] != cmd["id"] and c["command"] == cmd["command"] for c in cmds):
            raise ValueError(f"/{cmd['command']} already exists")
        if any(c["id"] == cmd["id"] for c in cmds):
            cmds = [cmd if c["id"] == cmd["id"] else c for c in cmds]
        else:
            if len(cmds) >= MAX_COMMANDS:
                raise ValueError("too many commands")
            cmds.append(cmd)
        await self.async_set_commands(entry_id, cmds)
        return cmd

    async def async_delete_command(self, entry_id: str, command_id: str) -> None:
        await self.async_set_commands(entry_id, [c for c in self.commands(entry_id) if c["id"] != command_id])

    def migrated(self, entry_id: str) -> bool:
        return bool((self._data.get(entry_id) or {}).get("migrated"))

    async def async_set(self, entry_id: str, rules: list[dict[str, Any]], *, migrated: bool = True) -> None:
        entry = dict(self._data.get(entry_id) or {})
        entry.update({"rules": rules[:MAX_RULES], "migrated": migrated})
        self._data[entry_id] = entry
        await self._save()

    async def async_upsert(self, entry_id: str, raw: dict[str, Any]) -> dict[str, Any]:
        rules = self.rules(entry_id)
        existing_id = raw.get("id")
        rule = clean_rule(raw, existing_id if any(r["id"] == existing_id for r in rules) else None)
        if any(r["id"] == rule["id"] for r in rules):
            rules = [rule if r["id"] == rule["id"] else r for r in rules]
        else:
            if len(rules) >= MAX_RULES:
                raise ValueError("too many rules")
            rules.append(rule)
        await self.async_set(entry_id, rules)
        return rule

    async def async_delete(self, entry_id: str, rule_id: str) -> None:
        await self.async_set(entry_id, [r for r in self.rules(entry_id) if r["id"] != rule_id])


async def async_get_rules(hass: HomeAssistant) -> RulesStore:
    store = hass.data.get(DATA_KEY)
    if store is None:
        store = RulesStore(hass)
        await store.async_load()
        hass.data[DATA_KEY] = store
    return store


async def _migrate_options(hass: HomeAssistant, entry: Any, store: RulesStore) -> None:
    """The former *Configure → Notifications* options become a first rule (once)."""
    if store.migrated(entry.entry_id):
        return
    rules = store.rules(entry.entry_id)
    aliases = list(entry.options.get(CONF_MIRROR_TARGETS) or [])
    registry = registry_for(hass, entry.entry_id)
    if not rules and aliases and registry is not None:
        refs = [t.chat_ref for a in aliases if (t := registry.get(a)) is not None and t.chat_ref]
        if refs:
            services = bool(entry.options.get(CONF_MIRROR_SERVICES, True))
            rules = [
                clean_rule(
                    {
                        "name": "Notifications Home Assistant",
                        "source": "all" if services else "bell",
                        "targets": refs,
                    }
                )
            ]
            _LOGGER.info("Notification options migrated to a rule (%d chat(s))", len(refs))
    await store.async_set(entry.entry_id, rules, migrated=True)


async def async_send_to_chats(hass: HomeAssistant, entry_id: str, chat_refs: list[str], text: str) -> list[str]:
    """Send `text` to every chat; return one error string per failure."""
    runtime = hass.data.get(DOMAIN, {}).get(entry_id) or {}
    client = runtime.get("client")
    if client is None or not client.connected:
        return ["bridge not connected"]
    errors: list[str] = []
    for ref in chat_refs:
        try:
            await send_with_auto_mentions(client, ref, text)
        except SimplexWsError as err:
            errors.append(f"{ref}: {err}")
    return errors


async def async_setup_rules(hass: Any, entry: Any) -> Callable[[], None]:
    """Listen to bell notifications, `notify.*` calls and state changes; apply the rules."""
    from homeassistant.components import persistent_notification as pn  # lazy: needs HA
    from homeassistant.helpers.event import async_track_time_interval  # lazy: needs HA

    store = await async_get_rules(hass)
    await _migrate_options(hass, entry, store)
    eid = entry.entry_id

    async def _deliver(rule: dict[str, Any], label: str, text: str, entry: dict[str, Any]) -> None:
        errors = await async_send_to_chats(hass, eid, rule["targets"], text)
        if errors:
            entry.update(outcome="; ".join(errors), ok=False)
            _LOGGER.warning("Rule '%s' (%s) not delivered: %s", rule["name"], label, "; ".join(errors))
        else:
            entry.update(outcome="sent", ok=True)
            _LOGGER.debug("Rule '%s' delivered (%s)", rule["name"], label)

    held: dict[str, list[str]] = {}
    last_sent: dict[tuple[str, str], float] = {}
    suppressed: dict[tuple[str, str], int] = {}

    def _route(rule: dict[str, Any], label: str, text: str, entry: dict[str, Any]) -> None:
        """Apply repeat grouping and quiet hours, then deliver."""
        key = (rule["id"], text)
        cooldown = int(rule.get("cooldown") or 0) * 60
        now = time.monotonic()
        if cooldown and now - last_sent.get(key, -1e9) < cooldown:
            suppressed[key] = suppressed.get(key, 0) + 1
            entry.update(outcome=f"regroupée ({suppressed[key]} doublon(s) en attente)", ok=None)
            return
        if not rule.get("urgent") and in_quiet(rule, _now()):
            if rule.get("quiet_mode") == "drop":
                entry.update(outcome="ignorée (heures calmes)", ok=None)
            else:
                queue = held.setdefault(rule["id"], [])
                if len(queue) < MAX_HELD:
                    queue.append(text.replace("\n", " ")[:200])
                entry.update(outcome="retenue jusqu'à la fin des heures calmes", ok=None)
            return
        last_sent[key] = now
        extra = suppressed.pop(key, 0)
        if extra:
            text = f"{text}\n🔁 +{extra} identique(s)"
        hass.async_create_task(_deliver(rule, label, text, entry))

    async def _tick(_now_arg: Any = None) -> None:
        """Once a minute: send the digest of rules whose quiet hours are over."""
        from .summaries import is_due  # noqa: PLC0415

        now = _now()
        for summary in store.summaries(eid):
            if is_due(summary, now):
                await _send_summary(summary, now)
        current = {r["id"]: r for r in store.rules(eid)}
        for rid in list(held):
            rule = current.get(rid)
            if rule is None or not rule.get("enabled"):
                held.pop(rid, None)
            elif not in_quiet(rule, _now()):
                items = held.pop(rid)
                entry = store.record("digest", f"{len(items)} retenue(s)", "sending…", rule["name"])
                await _deliver(rule, "digest", digest_text(items), entry)

    async def _send_summary(summary: dict[str, Any], now: datetime) -> None:
        from .summaries import build_text  # noqa: PLC0415

        await store.async_mark_summary_sent(eid, summary["id"], now.date().isoformat())
        entry = store.record("summary", summary["name"], "sending…", summary["name"])
        await _deliver(summary, "summary", build_text(summary, hass.states), entry)

    def _fire_all(kind: str, label: str, texts: list[tuple[dict[str, Any], str | None]]) -> None:
        """Deliver every matching rule; log the event even when no rule matched."""
        matched = [(rule, text) for rule, text in texts if text]
        if not matched:
            store.record(kind, label, "no rule matches", ok=None)
            return
        for rule, text in matched:
            entry = store.record(kind, label, "sending…", rule["name"])
            _route(rule, label, text, entry)

    @callback
    def _on_bell(update_type: Any, notifications: dict[str, dict[str, Any]]) -> None:
        # "updated" matters: a notification re-created with the same id is an update.
        if str(getattr(update_type, "value", update_type)) not in ("added", "updated"):
            return
        for nid, data in notifications.items():
            if str(nid).startswith(DOMAIN):  # never forward our own (a down bridge would loop)
                continue
            _fire_all("bell", str(nid), [(rule, bell_text(rule, data)) for rule in store.rules(eid)])

    @callback
    def _on_service(event: Any) -> None:
        d = event.data
        if d.get("domain") != "notify" or str(d.get("service", "")).startswith(DOMAIN):
            return
        data = d.get("service_data") or {}
        _fire_all(
            "notify",
            f"notify.{d.get('service')}",
            [(rule, service_text(rule, "notify", d.get("service", ""), data)) for rule in store.rules(eid)],
        )

    @callback
    def _on_state(event: Any) -> None:
        d = event.data
        entity_id = d.get("entity_id", "")
        rules = [r for r in store.rules(eid) if r.get("source") == "state" and r.get("entity_id") == entity_id]
        if not rules:
            return
        old, new = d.get("old_state"), d.get("new_state")
        name = (new.attributes.get("friendly_name") if new is not None else None) or entity_id
        _fire_all(
            "state",
            entity_id,
            [(rule, state_text(rule, entity_id, old.state if old else None, new.state if new else None, name)) for rule in rules],
        )

    from .commands import async_setup_commands  # noqa: PLC0415

    _LOGGER.info(
        "Notification rules active (%d rule(s), %d command(s))", len(store.rules(eid)), len(store.commands(eid))
    )
    async def _run_summary(summary_id: str) -> str:
        summary = next((i for i in store.summaries(eid) if i["id"] == summary_id), None)
        if summary is None:
            return "unknown summary"
        from .summaries import build_text  # noqa: PLC0415

        entry = store.record("summary", summary["name"], "sending…", summary["name"])
        await _deliver(summary, "summary", build_text(summary, hass.states), entry)
        return entry["outcome"]

    hass.data.setdefault(SUMMARY_RUNNERS, {})[eid] = _run_summary
    unsubs = [
        pn.async_register_callback(hass, _on_bell),
        hass.bus.async_listen("call_service", _on_service),
        hass.bus.async_listen("state_changed", _on_state),
        async_setup_commands(hass, entry, store),
        async_track_time_interval(hass, _tick, timedelta(minutes=1)),
    ]

    def _unsub() -> None:
        for u in unsubs:
            u()

    return _unsub
