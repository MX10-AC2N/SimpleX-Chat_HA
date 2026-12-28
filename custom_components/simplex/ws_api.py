"""Home Assistant WebSocket API commands used by the simplex-chat-card frontend.

Why a HA websocket_api command rather than a REST endpoint: the card already
needs to subscribe to HA's event bus for live updates (`simplex_message_
received`), which only works over the same `hass.connection` the frontend
already holds. Piggy-backing the history fetch on that same connection
avoids a second auth/transport path and matches how other HA frontend
cards (e.g. the logbook, history graphs) fetch their initial data.
"""

from __future__ import annotations

import logging
from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError

from .const import (
    CONF_MAX_STORAGE_MB,
    CONF_RETENTION_DAYS,
    DEFAULT_INBOX_DIR,
    DEFAULT_MAX_STORAGE_MB,
    DEFAULT_OUTBOX_DIR,
    DEFAULT_RETENTION_DAYS,
    DOMAIN,
)
from .prefs import async_get_prefs
from .commands import async_run_command
from .rules import SUMMARY_RUNNERS, async_get_rules, async_send_to_chats, clean_rule
from .websocket_client import SimplexWsClient, SimplexWsError

_LOGGER = logging.getLogger(__name__)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "simplex/history",
        vol.Required("alias"): str,
        vol.Optional("limit", default=50): vol.All(int, vol.Range(min=1, max=200)),
        # Pass the `item_id` of the oldest message currently loaded by the
        # card to page further into the past ("load older" / infinite
        # scroll) — see SimplexWsClient.get_chat_history for the confirmed
        # `/_get chat ... before=<id> count=<limit>` command this maps to.
        vol.Optional("before_item_id"): vol.All(int, vol.Range(min=1)),
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.async_response
async def ws_get_history(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Return chat items for one alias, normalized for the chat card.

    Without `before_item_id`: the most recent `limit` messages (initial
    load). With it: up to `limit` messages older than that item — the
    "load older" page. `has_more` tells the card whether another older
    page likely exists (heuristic: a full page came back; the CLI doesn't
    return an authoritative "more remain" flag for this specific query).
    """
    alias = msg["alias"]
    try:
        data = _find_entry_data_for_alias(hass, alias, msg.get("entry_id"))
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "unknown_alias", str(err))
        return

    chat_ref = data["targets"][alias].get("chat_ref")
    if not chat_ref:
        connection.send_error(msg["id"], "unknown_alias", f"Alias '{alias}' has no chat_ref")
        return

    client: SimplexWsClient = data["client"]
    limit = msg["limit"]
    try:
        raw_items = await client.get_chat_history(
            chat_ref, limit=limit, before_item_id=msg.get("before_item_id")
        )
    except SimplexWsError as err:
        connection.send_error(msg["id"], "simplex_error", str(err))
        return

    # Imported here (not at module load) to avoid a circular import with
    # __init__.py, which also uses this normalizer for live events.
    from . import normalize_chat_item

    messages = []
    for raw in raw_items:
        normalized = normalize_chat_item(
            raw, data.get("targets", {}), data.get("inbox_dir"), outbox_dir=data.get("outbox_dir")
        )
        if normalized is not None:
            messages.append(normalized)

    connection.send_result(
        msg["id"],
        {
            "alias": alias,
            "chat_ref": chat_ref,
            "messages": messages,
            "has_more": len(raw_items) >= limit,
        },
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): "simplex/conversations",
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.async_response
async def ws_get_conversations(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Return one preview row per known chat (last message + unread count).

    Backs the "home screen" conversation-list card
    (`simplex-conversations-card`). Every chat the integration knows about
    is listed — the manually configured ones *and* the auto-discovered
    contacts/groups — so the card is useful without any manual setup.

    `unread_count` reads `chatStats.unreadCount`, confirmed present on
    every chat preview by reading the CLI's own source (`data ChatStats =
    ChatStats { unreadCount :: Int, ... }` in src/Simplex/Chat/Messages.hs,
    v7.1.4 — the exact version pinned in mx10-ac2n/simplex-bridge) — not a
    guess. The `.get()`/`in` checks below are kept anyway as plain
    defensive coding, not because the field's presence is in doubt.
    """
    from . import normalize_chat_item

    entries = _all_entries(hass, msg.get("entry_id"))
    if not entries:
        connection.send_error(msg["id"], "unknown_alias", "No configured SimpleX entry")
        return

    conversations: list[dict[str, Any]] = []
    for data in entries:
        client: SimplexWsClient = data["client"]
        targets = data.get("targets", {})
        registry = data.get("registry")
        try:
            chats = await client.get_chats()
        except SimplexWsError as err:
            connection.send_error(msg["id"], "simplex_error", str(err))
            return

        by_ref = {}
        for chat in chats:
            info = chat.get("chatInfo") or {}
            contact = info.get("contact") or {}
            group = info.get("groupInfo") or {}
            ref = None
            if contact.get("contactId") is not None:
                ref = f"@{contact['contactId']}"
            elif group.get("groupId") is not None:
                ref = f"#{group['groupId']}"
            if ref:
                by_ref[ref] = chat

        # Every known chat gets a row, even when the CLI has no preview for
        # it yet (a contact that never wrote to us, for instance).
        rows: dict[str, dict[str, Any]] = {}
        for alias, target in targets.items():
            chat_ref = target.get("chat_ref")
            if not chat_ref:
                continue
            rows[chat_ref] = {
                "alias": alias,
                "chat_ref": chat_ref,
                "name": target.get("name") or alias,
                "type": target.get("type", "contact"),
                "discovered": bool(target.get("discovered")),
                "connected": True,
                "last_message": None,
                "unread_count": None,
            }

        for ref, chat in by_ref.items():
            row = rows.get(ref)
            if row is None:
                # A chat the CLI knows about but the registry does not (yet):
                # surface it anyway rather than hiding the conversation.
                info = chat.get("chatInfo") or {}
                contact = info.get("contact") or {}
                group = info.get("groupInfo") or {}
                name = (
                    contact.get("localDisplayName")
                    or group.get("localDisplayName")
                    or ref
                )
                row = {
                    "alias": name,
                    "chat_ref": ref,
                    "name": name,
                    "type": "group" if group else "contact",
                    "discovered": True,
                    "connected": True,
                    "last_message": None,
                    "unread_count": None,
                }
                rows[ref] = row

            items = chat.get("chatItems") or []
            for raw in reversed(items):
                normalized = normalize_chat_item(raw, targets, data.get("inbox_dir"), outbox_dir=data.get("outbox_dir"))
                if normalized is not None:
                    row["last_message"] = normalized
                    break
            stats = chat.get("chatStats") or {}
            if isinstance(stats, dict) and "unreadCount" in stats:
                row["unread_count"] = stats.get("unreadCount")
                # Keep the registry in sync so the per-contact unread
                # sensors show the CLI's authoritative counter.
                if registry is not None:
                    registry.update_state(ref, unread_count=stats.get("unreadCount"))

        # Prefer the registry's live state (last message received while HA
        # was running) over the CLI preview when the preview is empty.
        for ref, row in rows.items():
            target = registry.by_ref(ref) if registry is not None else None
            if target is None:
                continue
            row["connected"] = bool(target.connected)
            if row["last_message"] is None and target.last_message:
                row["last_message"] = {
                    "text": target.last_message,
                    "direction": target.last_direction,
                    "timestamp": target.last_timestamp,
                    "alias": target.alias,
                    "chat_ref": ref,
                }
            if row["unread_count"] is None and target.unread_count:
                row["unread_count"] = target.unread_count

        conversations.extend(rows.values())

    prefs = await async_get_prefs(hass)
    for row in conversations:
        row.update(prefs.get(row["chat_ref"]))
        if row.get("display_name"):
            row["original_name"] = row["name"]
            row["name"] = row["display_name"]

    connection.send_result(msg["id"], {"conversations": conversations})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "simplex/contacts",
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.async_response
async def ws_get_contacts(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Return the known chats and the raw CLI contact/group lists.

    `targets` is the merged view (configured + auto-discovered) with the
    live state; `contacts` and `groups` are the raw records returned by the
    CLI, for UIs that want more than the display name.
    """
    entries = _all_entries(hass, msg.get("entry_id"))
    if not entries:
        connection.send_error(msg["id"], "unknown_alias", "No configured SimpleX entry")
        return

    result: dict[str, Any] = {"targets": {}, "contacts": [], "groups": []}
    for data in entries:
        client: SimplexWsClient = data["client"]
        registry = data.get("registry")
        if registry is not None:
            for target in registry.targets:
                result["targets"][target.alias] = {
                    "chat_ref": target.chat_ref,
                    "name": target.name,
                    "type": target.type,
                    "discovered": target.discovered,
                    "connected": target.connected,
                    "unread_count": target.unread_count,
                    "last_message": target.last_message,
                    "last_timestamp": target.last_timestamp,
                }
        try:
            result["contacts"] = await client.list_contacts()
        except SimplexWsError as err:
            _LOGGER.debug("simplex/contacts: list_contacts failed: %s", err)
        try:
            result["groups"] = await client.list_groups()
        except SimplexWsError as err:
            _LOGGER.debug("simplex/contacts: list_groups failed: %s", err)

    connection.send_result(msg["id"], result)


def _all_entries(hass: HomeAssistant, entry_id: str | None) -> list[dict[str, Any]]:
    domain_data = {
        k: v for k, v in hass.data.get(DOMAIN, {}).items() if isinstance(v, dict) and "client" in v
    }
    if entry_id:
        data = domain_data.get(entry_id)
        return [data] if data else []
    return list(domain_data.values())


def _find_entry_data_for_alias(
    hass: HomeAssistant, alias: str, entry_id: str | None
) -> dict[str, Any]:
    domain_data = {
        k: v for k, v in hass.data.get(DOMAIN, {}).items() if isinstance(v, dict) and "client" in v
    }
    if entry_id:
        data = domain_data.get(entry_id)
        if data and alias in data.get("targets", {}):
            return data
        raise HomeAssistantError(f"Unknown SimpleX alias: {alias}")
    for data in domain_data.values():
        if alias in data.get("targets", {}):
            return data
    raise HomeAssistantError(f"Unknown SimpleX alias: {alias}")


@websocket_api.websocket_command(
    {
        vol.Required("type"): "simplex/search",
        vol.Required("query"): str,
        vol.Optional("limit", default=50): vol.All(int, vol.Range(min=1, max=200)),
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.async_response
async def ws_search(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Search every conversation at once.

    Backs the search field of the conversation-list card. The CLI command
    is `/_get items count=<n> search=<text>` — it matches the message text
    across all the chats, and each result carries the conversation it
    belongs to.
    """
    from . import normalize_chat_item

    query = str(msg["query"]).strip()
    if not query:
        connection.send_result(msg["id"], {"query": query, "count": 0, "results": []})
        return

    entries = _all_entries(hass, msg.get("entry_id"))
    if not entries:
        connection.send_error(msg["id"], "unknown_alias", "No configured SimpleX entry")
        return

    results: list[dict[str, Any]] = []
    count = 0
    for data in entries:
        client: SimplexWsClient = data["client"]
        targets = data.get("targets", {})
        try:
            raw_items = await client.search_items(query, limit=msg["limit"])
        except SimplexWsError as err:
            connection.send_error(msg["id"], "simplex_error", str(err))
            return

        groups: dict[str, dict[str, Any]] = {}
        for raw in raw_items:
            normalized = normalize_chat_item(raw, targets, data.get("inbox_dir"), outbox_dir=data.get("outbox_dir"))
            if normalized is None:
                continue
            chat_ref = normalized.get("chat_ref") or "?"
            group = groups.get(chat_ref)
            if group is None:
                group = {
                    "chat_ref": chat_ref,
                    "alias": normalized.get("alias"),
                    "name": normalized.get("display_name") or normalized.get("alias"),
                    "type": normalized.get("type"),
                    "messages": [],
                }
                groups[chat_ref] = group
            group["messages"].append(normalized)
            count += 1
        results.extend(groups.values())

    connection.send_result(
        msg["id"], {"query": query, "count": count, "results": results}
    )


@websocket_api.websocket_command(
    {
        vol.Required("type"): "simplex/activity",
        vol.Optional("days", default=30): vol.All(int, vol.Range(min=1, max=365)),
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.async_response
async def ws_activity(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Return the message activity (per day, per chat).

    Backs the activity panel of the dashboards: a daily series and a
    per-chat breakdown.
    """
    from .stats import summary as activity_summary

    entries = _all_entries(hass, msg.get("entry_id"))
    if not entries:
        connection.send_error(msg["id"], "unknown_alias", "No configured SimpleX entry")
        return

    targets = []
    for data in entries:
        registry = data.get("registry")
        if registry is not None:
            targets.extend(registry.targets)

    connection.send_result(msg["id"], activity_summary(targets, msg["days"]))


@websocket_api.websocket_command(
    {
        vol.Required("type"): "simplex/invitation",
        vol.Optional("kind", default="one_time"): vol.In(["one_time", "address"]),
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_invitation(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Create a link a person can scan to connect with Home Assistant.

    `one_time`: a fresh single-use invitation (APIAddContact). `address`: the
    long-term contact address (created on first use), reusable by anyone who
    has it. Admin only: a link lets someone talk to the home.
    """
    entries = _all_entries(hass, msg.get("entry_id"))
    if not entries:
        connection.send_error(msg["id"], "unknown_alias", "No configured SimpleX entry")
        return
    client: SimplexWsClient = entries[0]["client"]
    try:
        if msg["kind"] == "address":
            link = await client.get_user_address()
        else:
            link = await client.create_invite()
    except SimplexWsError as err:
        connection.send_error(msg["id"], "invite_failed", str(err))
        return
    if not link:
        connection.send_error(msg["id"], "invite_failed", "No link returned by the SimpleX CLI")
        return
    connection.send_result(msg["id"], {"kind": msg["kind"], "link": link})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "simplex/recorder_link",
        vol.Required("alias"): str,
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_recorder_link(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Create a short-lived token for the HTTPS voice recorder page (see recorder.py)."""
    from .recorder import RecorderTokens  # noqa: PLC0415

    entries = [
        (eid, d)
        for eid, d in hass.data.get(DOMAIN, {}).items()
        if isinstance(d, dict) and "client" in d and (not msg.get("entry_id") or eid == msg["entry_id"])
        and msg["alias"] in d.get("targets", {})
    ]
    if not entries:
        connection.send_error(msg["id"], "unknown_alias", "Unknown conversation")
        return
    entry_id, data = entries[0]
    if not data.get("recorder_port") or not data.get("recorder_running"):
        connection.send_error(msg["id"], "recorder_disabled", "The HTTPS voice recorder is not enabled")
        return
    tokens = hass.data.setdefault(f"{DOMAIN}_recorder_tokens", RecorderTokens())
    target = data["targets"][msg["alias"]]
    token = tokens.create(msg["alias"], entry_id, target.get("name") or msg["alias"])
    connection.send_result(msg["id"], {"port": data["recorder_port"], "token": token})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "simplex/prefs_set",
        vol.Required("chat_ref"): vol.Match(r"^[@#]\d+$"),
        vol.Optional("pinned"): bool,
        vol.Optional("muted"): bool,
        vol.Optional("archived"): bool,
        vol.Optional("replies"): [str],
        vol.Optional("display_name"): str,
    }
)
@websocket_api.async_response
async def ws_prefs_set(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Pin / mute / archive a conversation and edit its text quick replies (stored in HA)."""
    prefs = await async_get_prefs(hass)
    changes = {k: msg[k] for k in ("pinned", "muted", "archived", "replies", "display_name") if k in msg}
    result = await prefs.async_update(msg["chat_ref"], changes)
    connection.send_result(msg["id"], {"chat_ref": msg["chat_ref"], **result})


def _entry_options(hass: HomeAssistant, entry_id: str) -> dict[str, Any]:
    entry = hass.config_entries.async_get_entry(entry_id)
    return dict(entry.options) if entry is not None else {}


def _short_error(err: Any) -> str | None:
    if not err:
        return None
    return str(err.get("message") if isinstance(err, dict) and err.get("message") else err)[:200]


def _health_for_entry(entry_id: str, data: dict[str, Any], options: dict[str, Any]) -> dict[str, Any]:
    """Blocking part of the health report (folder statistics)."""
    from .storage import directory_stats  # noqa: PLC0415

    client: SimplexWsClient = data["client"]
    registry = data.get("registry")
    targets = data.get("targets", {})
    return {
        "entry_id": entry_id,
        "connected": bool(client.connected),
        "last_error": _short_error(client.last_error),
        "contacts": sum(1 for t in targets.values() if t.get("type", "contact") != "group"),
        "groups": sum(1 for t in targets.values() if t.get("type") == "group"),
        "unread": sum(int(t.unread_count or 0) for t in registry.targets) if registry is not None else 0,
        "inbox": directory_stats(data.get("inbox_dir", DEFAULT_INBOX_DIR)),
        "outbox": directory_stats(data.get("outbox_dir", DEFAULT_OUTBOX_DIR)),
        "retention_days": int(options.get(CONF_RETENTION_DAYS, DEFAULT_RETENTION_DAYS) or 0),
        "max_storage_mb": int(options.get(CONF_MAX_STORAGE_MB, DEFAULT_MAX_STORAGE_MB) or 0),
        "recorder_port": data.get("recorder_port") or 0,
        "recorder_running": bool(data.get("recorder_running")),
    }


@websocket_api.websocket_command(
    {
        vol.Required("type"): "simplex/health",
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_health(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Health report: bridge connection, counters, media folders, retention, recorder."""
    report = []
    for eid, data in hass.data.get(DOMAIN, {}).items():
        if not isinstance(data, dict) or "client" not in data:
            continue
        if msg.get("entry_id") and eid != msg["entry_id"]:
            continue
        report.append(await hass.async_add_executor_job(_health_for_entry, eid, data, _entry_options(hass, eid)))
    if not report:
        connection.send_error(msg["id"], "unknown_alias", "No configured SimpleX entry")
        return
    try:
        from homeassistant.loader import async_get_integration  # noqa: PLC0415

        version = str((await async_get_integration(hass, DOMAIN)).version)
    except Exception:  # noqa: BLE001
        version = ""
    connection.send_result(msg["id"], {"version": version, "entries": report})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "simplex/cleanup",
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_cleanup(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Run the media retention cleanup now, with the limits set in the options."""
    from .storage import _cleanup_entry  # noqa: PLC0415

    lines: list[str] = []
    for eid, data in hass.data.get(DOMAIN, {}).items():
        if not isinstance(data, dict) or "client" not in data:
            continue
        if msg.get("entry_id") and eid != msg["entry_id"]:
            continue
        opts = _entry_options(hass, eid)
        days = int(opts.get(CONF_RETENTION_DAYS, DEFAULT_RETENTION_DAYS) or 0)
        max_mb = int(opts.get(CONF_MAX_STORAGE_MB, DEFAULT_MAX_STORAGE_MB) or 0)
        if days <= 0 and max_mb <= 0:
            continue
        lines.extend(await hass.async_add_executor_job(_cleanup_entry, data, days, max_mb))
    connection.send_result(msg["id"], {"lines": lines})


def _entry_for(hass: HomeAssistant, entry_id: str | None) -> str | None:
    for eid, data in hass.data.get(DOMAIN, {}).items():
        if isinstance(data, dict) and "client" in data and (not entry_id or eid == entry_id):
            return eid
    return None


@websocket_api.websocket_command({vol.Required("type"): "simplex/rules_list", vol.Optional("entry_id"): str})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_rules_list(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Notification rules (HA events -> SimpleX chats)."""
    eid = _entry_for(hass, msg.get("entry_id"))
    if eid is None:
        connection.send_error(msg["id"], "unknown_alias", "No configured SimpleX entry")
        return
    store = await async_get_rules(hass)
    connection.send_result(msg["id"], {"entry_id": eid, "rules": store.rules(eid)})


@websocket_api.websocket_command(
    {vol.Required("type"): "simplex/rules_save", vol.Required("rule"): dict, vol.Optional("entry_id"): str}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_rules_save(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Create or update a rule (an `id` that already exists updates it)."""
    eid = _entry_for(hass, msg.get("entry_id"))
    if eid is None:
        connection.send_error(msg["id"], "unknown_alias", "No configured SimpleX entry")
        return
    store = await async_get_rules(hass)
    try:
        rule = await store.async_upsert(eid, msg["rule"])
    except ValueError as err:
        connection.send_error(msg["id"], "invalid_rule", str(err))
        return
    connection.send_result(msg["id"], {"rule": rule, "rules": store.rules(eid)})


@websocket_api.websocket_command(
    {vol.Required("type"): "simplex/rules_delete", vol.Required("rule_id"): str, vol.Optional("entry_id"): str}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_rules_delete(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    eid = _entry_for(hass, msg.get("entry_id"))
    if eid is None:
        connection.send_error(msg["id"], "unknown_alias", "No configured SimpleX entry")
        return
    store = await async_get_rules(hass)
    await store.async_delete(eid, msg["rule_id"])
    connection.send_result(msg["id"], {"rules": store.rules(eid)})


@websocket_api.websocket_command(
    {vol.Required("type"): "simplex/rules_test", vol.Required("targets"): [str], vol.Optional("entry_id"): str}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_rules_test(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Send a test message to the given chats and report what happened."""
    eid = _entry_for(hass, msg.get("entry_id"))
    if eid is None:
        connection.send_error(msg["id"], "unknown_alias", "No configured SimpleX entry")
        return
    try:
        targets = clean_rule({"targets": msg["targets"]})["targets"]
    except ValueError as err:
        connection.send_error(msg["id"], "invalid_rule", str(err))
        return
    errors = await async_send_to_chats(hass, eid, targets, "🔔 *Home Assistant*\nTest de notification ✅")
    connection.send_result(msg["id"], {"ok": not errors, "errors": errors})


@websocket_api.websocket_command({vol.Required("type"): "simplex/commands_list", vol.Optional("entry_id"): str})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_commands_list(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    eid = _entry_for(hass, msg.get("entry_id"))
    if eid is None:
        connection.send_error(msg["id"], "unknown_alias", "No configured SimpleX entry")
        return
    store = await async_get_rules(hass)
    connection.send_result(msg["id"], {"commands": store.commands(eid)})


@websocket_api.websocket_command(
    {vol.Required("type"): "simplex/commands_save", vol.Required("command"): dict, vol.Optional("entry_id"): str}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_commands_save(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    eid = _entry_for(hass, msg.get("entry_id"))
    if eid is None:
        connection.send_error(msg["id"], "unknown_alias", "No configured SimpleX entry")
        return
    store = await async_get_rules(hass)
    try:
        await store.async_upsert_command(eid, msg["command"])
    except ValueError as err:
        connection.send_error(msg["id"], "invalid_command", str(err))
        return
    connection.send_result(msg["id"], {"commands": store.commands(eid)})


@websocket_api.websocket_command(
    {vol.Required("type"): "simplex/commands_delete", vol.Required("command_id"): str, vol.Optional("entry_id"): str}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_commands_delete(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    eid = _entry_for(hass, msg.get("entry_id"))
    if eid is None:
        connection.send_error(msg["id"], "unknown_alias", "No configured SimpleX entry")
        return
    store = await async_get_rules(hass)
    await store.async_delete_command(eid, msg["command_id"])
    connection.send_result(msg["id"], {"commands": store.commands(eid)})


@websocket_api.websocket_command(
    {vol.Required("type"): "simplex/commands_run", vol.Required("command_id"): str, vol.Optional("entry_id"): str}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_commands_run(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Run a command now from the dashboard (to try it); returns the reply text."""
    eid = _entry_for(hass, msg.get("entry_id"))
    if eid is None:
        connection.send_error(msg["id"], "unknown_alias", "No configured SimpleX entry")
        return
    store = await async_get_rules(hass)
    command = next((c for c in store.commands(eid) if c["id"] == msg["command_id"]), None)
    if command is None:
        connection.send_error(msg["id"], "unknown_alias", "Unknown command")
        return
    text = await async_run_command(hass, command)
    connection.send_result(msg["id"], {"ok": text.startswith("✅") or not text.startswith("❌"), "text": text})


@websocket_api.websocket_command({vol.Required("type"): "simplex/rules_log"})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_rules_log(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """What the notification engine saw recently and what it did with it."""
    store = await async_get_rules(hass)
    connection.send_result(msg["id"], {"log": list(store.log)})


def _contact_id(ref: str) -> int:
    return int(ref[1:])


def _group_name(group: dict[str, Any]) -> str:
    return str(
        (group.get("groupProfile") or {}).get("displayName") or group.get("localDisplayName") or f"#{group.get('groupId')}"
    )


async def _memberships(client: SimplexWsClient, contact_id: int) -> list[dict[str, Any]]:
    """Every group, flagged with the contact's groupMemberId when it belongs to it."""
    out: list[dict[str, Any]] = []
    for group in await client.list_groups():
        info = group.get("groupInfo") if isinstance(group.get("groupInfo"), dict) else group
        gid = info.get("groupId")
        if not isinstance(gid, int):
            continue
        member_id = None
        try:
            for m in await client.list_group_members(gid):
                if m.get("memberContactId") == contact_id:
                    member_id = m.get("groupMemberId")
                    break
        except SimplexWsError:
            pass
        out.append({"group_id": gid, "name": _group_name(info), "member_id": member_id})
    return out


@websocket_api.websocket_command(
    {
        vol.Required("type"): "simplex/contact_groups",
        vol.Required("contact_ref"): vol.Match(r"^@\d+$"),
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_contact_groups(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Groups of the bot, with whether the contact is a member of each."""
    eid = _entry_for(hass, msg.get("entry_id"))
    if eid is None:
        connection.send_error(msg["id"], "unknown_alias", "No configured SimpleX entry")
        return
    try:
        groups = await _memberships(hass.data[DOMAIN][eid]["client"], _contact_id(msg["contact_ref"]))
    except SimplexWsError as err:
        connection.send_error(msg["id"], "simplex_error", str(err))
        return
    connection.send_result(msg["id"], {"groups": groups})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "simplex/contact_manage",
        vol.Required("action"): vol.In(["group_add", "group_remove", "delete"]),
        vol.Required("contact_ref"): vol.Match(r"^@\d+$"),
        vol.Optional("group_id"): int,
        vol.Optional("entry_id"): str,
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_contact_manage(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Add a contact to a group, remove it from one, or delete it (rename is `prefs_set`)."""
    eid = _entry_for(hass, msg.get("entry_id"))
    if eid is None:
        connection.send_error(msg["id"], "unknown_alias", "No configured SimpleX entry")
        return
    client: SimplexWsClient = hass.data[DOMAIN][eid]["client"]
    cid = _contact_id(msg["contact_ref"])
    action = msg["action"]
    try:
        if action == "delete":
            await client.delete_contact(cid)
            prefs = await async_get_prefs(hass)
            await prefs.async_update(
                msg["contact_ref"],
                {"pinned": False, "muted": False, "archived": False, "replies": [], "display_name": ""},
            )
            connection.send_result(msg["id"], {"deleted": True})
            return
        gid = msg.get("group_id")
        if not isinstance(gid, int) or gid < 1:
            connection.send_error(msg["id"], "invalid_format", "group_id is required")
            return
        if action == "group_add":
            await client.add_group_member(gid, cid)
        else:
            member_id = next((g["member_id"] for g in await _memberships(client, cid) if g["group_id"] == gid), None)
            if not member_id:
                connection.send_error(msg["id"], "not_member", "This contact is not in that group")
                return
            await client.remove_group_member(gid, member_id)
        connection.send_result(msg["id"], {"groups": await _memberships(client, cid)})
    except SimplexWsError as err:
        connection.send_error(msg["id"], "simplex_error", str(err))


@websocket_api.websocket_command({vol.Required("type"): "simplex/summaries_list", vol.Optional("entry_id"): str})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_summaries_list(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    eid = _entry_for(hass, msg.get("entry_id"))
    if eid is None:
        connection.send_error(msg["id"], "unknown_alias", "No configured SimpleX entry")
        return
    store = await async_get_rules(hass)
    connection.send_result(msg["id"], {"summaries": store.summaries(eid)})


@websocket_api.websocket_command(
    {vol.Required("type"): "simplex/summaries_save", vol.Required("summary"): dict, vol.Optional("entry_id"): str}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_summaries_save(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    eid = _entry_for(hass, msg.get("entry_id"))
    if eid is None:
        connection.send_error(msg["id"], "unknown_alias", "No configured SimpleX entry")
        return
    store = await async_get_rules(hass)
    try:
        await store.async_upsert_summary(eid, msg["summary"])
    except ValueError as err:
        connection.send_error(msg["id"], "invalid_summary", str(err))
        return
    connection.send_result(msg["id"], {"summaries": store.summaries(eid)})


@websocket_api.websocket_command(
    {vol.Required("type"): "simplex/summaries_delete", vol.Required("summary_id"): str, vol.Optional("entry_id"): str}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_summaries_delete(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    eid = _entry_for(hass, msg.get("entry_id"))
    if eid is None:
        connection.send_error(msg["id"], "unknown_alias", "No configured SimpleX entry")
        return
    store = await async_get_rules(hass)
    await store.async_delete_summary(eid, msg["summary_id"])
    connection.send_result(msg["id"], {"summaries": store.summaries(eid)})


@websocket_api.websocket_command(
    {vol.Required("type"): "simplex/summaries_run", vol.Required("summary_id"): str, vol.Optional("entry_id"): str}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_summaries_run(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Send a summary now (to try it); returns the outcome."""
    eid = _entry_for(hass, msg.get("entry_id"))
    runner = (hass.data.get(SUMMARY_RUNNERS) or {}).get(eid) if eid else None
    if runner is None:
        connection.send_error(msg["id"], "unknown_alias", "No configured SimpleX entry")
        return
    outcome = await runner(msg["summary_id"])
    connection.send_result(msg["id"], {"ok": outcome == "sent", "outcome": outcome})


def async_register(hass: HomeAssistant) -> None:
    """Register this module's websocket commands (idempotent at the caller)."""
    websocket_api.async_register_command(hass, ws_get_history)
    websocket_api.async_register_command(hass, ws_get_conversations)
    websocket_api.async_register_command(hass, ws_get_contacts)
    websocket_api.async_register_command(hass, ws_search)
    websocket_api.async_register_command(hass, ws_activity)
    websocket_api.async_register_command(hass, ws_invitation)
    websocket_api.async_register_command(hass, ws_recorder_link)
    websocket_api.async_register_command(hass, ws_prefs_set)
    websocket_api.async_register_command(hass, ws_health)
    websocket_api.async_register_command(hass, ws_cleanup)
    websocket_api.async_register_command(hass, ws_rules_list)
    websocket_api.async_register_command(hass, ws_rules_save)
    websocket_api.async_register_command(hass, ws_rules_delete)
    websocket_api.async_register_command(hass, ws_rules_test)
    websocket_api.async_register_command(hass, ws_commands_list)
    websocket_api.async_register_command(hass, ws_commands_save)
    websocket_api.async_register_command(hass, ws_commands_delete)
    websocket_api.async_register_command(hass, ws_commands_run)
    websocket_api.async_register_command(hass, ws_rules_log)
    for _cmd in (ws_summaries_list, ws_summaries_save, ws_summaries_delete, ws_summaries_run):
        websocket_api.async_register_command(hass, _cmd)
    websocket_api.async_register_command(hass, ws_contact_groups)
    websocket_api.async_register_command(hass, ws_contact_manage)
