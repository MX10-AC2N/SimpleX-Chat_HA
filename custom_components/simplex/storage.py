"""Keep the shared media folders from growing without limit.

Every picture, voice message or file sent from Home Assistant is copied to the
outbox, and received attachments pile up in the inbox. Two optional limits
(both in the integration options) are enforced at startup and every few hours:

* `retention_days`: files older than this are deleted (0 = keep forever);
* `max_storage_mb`: when a folder is still larger, the oldest files go first
  (0 = no size limit).

Messages stay readable after a file is removed: the card falls back to the
thumbnail carried by the message. The inbox is mounted read-only in the
documented docker-compose; it is skipped (with one log line) unless it is
writable.
"""

from __future__ import annotations

import logging
import os
import time
from collections.abc import Callable
from datetime import timedelta
from pathlib import Path
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.helpers.event import async_call_later, async_track_time_interval

from .const import (
    CONF_MAX_STORAGE_MB,
    CONF_RETENTION_DAYS,
    DEFAULT_INBOX_DIR,
    DEFAULT_MAX_STORAGE_MB,
    DEFAULT_OUTBOX_DIR,
    DEFAULT_RETENTION_DAYS,
)

_LOGGER = logging.getLogger(__name__)

CLEANUP_INTERVAL = timedelta(hours=6)
FIRST_RUN_DELAY = 300  # seconds after setup


def prune_directory(
    directory: str | Path,
    max_age_days: int,
    max_total_mb: int,
    now: float | None = None,
) -> tuple[int, int]:
    """Delete old / excess files directly inside `directory` (blocking).

    Returns (files deleted, bytes freed). Sub-folders and hidden files are left
    alone. A file that cannot be deleted is skipped.
    """
    root = Path(directory)
    if not root.is_dir() or (max_age_days <= 0 and max_total_mb <= 0):
        return 0, 0
    now = time.time() if now is None else now
    files: list[tuple[float, int, Path]] = []
    for entry in root.iterdir():
        if entry.name.startswith(".") or entry.is_symlink() or not entry.is_file():
            continue
        try:
            st = entry.stat()
        except OSError:
            continue
        files.append((st.st_mtime, st.st_size, entry))
    files.sort(key=lambda f: f[0])  # oldest first

    deleted = freed = 0

    def _remove(size: int, path: Path) -> bool:
        try:
            path.unlink()
        except OSError as err:
            _LOGGER.debug("Cannot delete %s: %s", path, err)
            return False
        return True

    remaining: list[tuple[float, int, Path]] = []
    for mtime, size, path in files:
        if max_age_days > 0 and now - mtime > max_age_days * 86400:
            if _remove(size, path):
                deleted += 1
                freed += size
                continue
        remaining.append((mtime, size, path))

    if max_total_mb > 0:
        limit = max_total_mb * 1024 * 1024
        total = sum(size for _, size, _ in remaining)
        for _mtime, size, path in remaining:
            if total <= limit:
                break
            if _remove(size, path):
                deleted += 1
                freed += size
                total -= size
    return deleted, freed


def directory_stats(directory: str | Path) -> dict[str, Any]:
    """Count the files directly inside `directory` and add up their size (blocking)."""
    root = Path(directory)
    info: dict[str, Any] = {"path": str(root), "exists": root.is_dir(), "writable": False, "files": 0, "bytes": 0}
    if not info["exists"]:
        return info
    info["writable"] = os.access(root, os.W_OK)
    try:
        with os.scandir(root) as it:
            for item in it:
                if item.is_file(follow_symlinks=False) and not item.name.startswith("."):
                    info["files"] += 1
                    info["bytes"] += item.stat(follow_symlinks=False).st_size
    except OSError:
        pass
    return info


def _cleanup_entry(entry_data: dict[str, Any], days: int, max_mb: int) -> list[str]:
    """Run the cleanup for one entry (blocking). Returns log lines."""
    lines: list[str] = []
    for label, key, default in (
        ("outbox", "outbox_dir", DEFAULT_OUTBOX_DIR),
        ("inbox", "inbox_dir", DEFAULT_INBOX_DIR),
    ):
        folder = entry_data.get(key, default)
        if not os.path.isdir(folder):
            continue
        if not os.access(folder, os.W_OK):
            lines.append(f"{label} {folder} is read-only, skipped")
            continue
        deleted, freed = prune_directory(folder, days, max_mb)
        if deleted:
            lines.append(f"{label}: {deleted} file(s) removed, {freed / 1048576:.1f} MB freed")
    return lines


async def async_setup_cleanup(hass: HomeAssistant, entry: Any, entry_data: dict[str, Any]) -> Callable[[], None] | None:
    """Schedule the periodic cleanup; returns the unsubscribe callable (or None when disabled)."""
    days = int(entry.options.get(CONF_RETENTION_DAYS, DEFAULT_RETENTION_DAYS) or 0)
    max_mb = int(entry.options.get(CONF_MAX_STORAGE_MB, DEFAULT_MAX_STORAGE_MB) or 0)
    if days <= 0 and max_mb <= 0:
        return None

    warned_readonly = False

    async def _run(_now: Any = None) -> None:
        nonlocal warned_readonly
        try:
            lines = await hass.async_add_executor_job(_cleanup_entry, entry_data, days, max_mb)
        except Exception:  # noqa: BLE001
            _LOGGER.exception("SimpleX file cleanup failed")
            return
        for line in lines:
            if "read-only" in line:
                if not warned_readonly:
                    warned_readonly = True
                    _LOGGER.info("SimpleX file cleanup: %s", line)
            else:
                _LOGGER.info("SimpleX file cleanup: %s", line)

    cancel_first = async_call_later(hass, FIRST_RUN_DELAY, _run)
    cancel_loop = async_track_time_interval(hass, _run, CLEANUP_INTERVAL)

    def _cancel() -> None:
        cancel_first()
        cancel_loop()

    return _cancel
