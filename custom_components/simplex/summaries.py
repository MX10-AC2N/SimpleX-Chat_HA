"""Scheduled summaries: a message listing chosen entities, sent at a set time.

A summary has a time (`HH:MM`, Home Assistant time zone), optional weekdays
(0 = Monday; none = every day), a list of entities and the chats to send it to.
The rules engine checks them once a minute (`rules.py`); a summary is sent at
most once a day, within 30 minutes after its time (so a restart at noon does
not send the morning summary).
"""

from __future__ import annotations

import re
import uuid
from datetime import datetime
from typing import Any

from .rules import parse_hhmm

_CHAT_REF = re.compile(r"^[@#]\d+$")
_ENTITY = re.compile(r"^[a-z_]+\.[a-z0-9_]+$")
MAX_SUMMARIES = 10
MAX_ENTITIES = 30
GRACE_MINUTES = 30
_IGNORED = {"unknown", "unavailable", ""}


def clean_summary(raw: dict[str, Any], summary_id: str | None = None, last: str = "") -> dict[str, Any]:
    """Validated copy of a summary coming from the dashboard (raises ValueError)."""
    when = str(raw.get("time") or "").strip()
    if parse_hhmm(when) is None:
        raise ValueError("choose a time such as 08:00")
    targets = [t for t in dict.fromkeys(raw.get("targets") or []) if _CHAT_REF.match(str(t))]
    if not targets:
        raise ValueError("choose at least one chat")
    entities = [
        e for e in dict.fromkeys(str(e).strip().lower() for e in (raw.get("entities") or [])) if _ENTITY.match(e)
    ][:MAX_ENTITIES]
    header = str(raw.get("header") or "").strip()[:200]
    if not entities and not header:
        raise ValueError("choose at least one entity or write a text")
    days = sorted({int(d) for d in (raw.get("days") or []) if str(d).isdigit() and 0 <= int(d) <= 6})
    return {
        "id": summary_id or str(raw.get("id") or uuid.uuid4().hex[:8]),
        "name": str(raw.get("name") or "").strip()[:80] or "Résumé",
        "enabled": bool(raw.get("enabled", True)),
        "time": f"{parse_hhmm(when) // 60:02d}:{parse_hhmm(when) % 60:02d}",
        "days": days,
        "entities": entities,
        "header": header,
        "targets": targets,
        "last": last,
    }


def is_due(summary: dict[str, Any], now: datetime) -> bool:
    if not summary.get("enabled") or summary.get("last") == now.date().isoformat():
        return False
    days = summary.get("days") or []
    if days and now.weekday() not in days:
        return False
    start = parse_hhmm(summary.get("time"))
    if start is None:
        return False
    return 0 <= now.hour * 60 + now.minute - start < GRACE_MINUTES


def build_text(summary: dict[str, Any], states: Any) -> str:
    """The message: a title line, then one line per entity with its current state."""
    title = summary.get("header") or summary.get("name") or "Résumé"
    lines = [f"📋 *{title}*"]
    for entity_id in summary.get("entities") or []:
        st = states.get(entity_id)
        if st is None:
            lines.append(f"• {entity_id} : introuvable")
            continue
        name = (st.attributes or {}).get("friendly_name") or entity_id
        state = "—" if st.state in _IGNORED else st.state
        unit = (st.attributes or {}).get("unit_of_measurement") or ""
        lines.append(f"• {name} : {state}{(' ' + unit) if unit and state != '—' else ''}")
    return "\n".join(lines)
