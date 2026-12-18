"""Make browser recordings playable on every SimpleX app.

`MediaRecorder` produces WebM/Opus (Chrome, Android WebView) or Ogg. Android
plays those, but iOS does not reliably. SimpleX's own apps record AAC in an
`.m4a` container, so when `ffmpeg` is available the upload is converted to
that; without it (or on failure) the original file is sent unchanged.
"""

from __future__ import annotations

import asyncio
import logging
import shutil
from pathlib import Path

_LOGGER = logging.getLogger(__name__)

PLAYABLE_EXTENSIONS = {".m4a", ".mp4", ".aac", ".mp3"}
CONVERT_TIMEOUT = 60.0


async def ensure_m4a(path: str | Path) -> str:
    """Return the path of an AAC/m4a version of `path` (the original path when no conversion is needed or possible)."""
    src = Path(path)
    if src.suffix.lower() in PLAYABLE_EXTENSIONS:
        return str(src)
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        _LOGGER.debug("ffmpeg not found; sending %s as recorded", src.name)
        return str(src)
    dest = src.with_suffix(".m4a")
    try:
        proc = await asyncio.create_subprocess_exec(
            ffmpeg, "-y", "-loglevel", "error", "-i", str(src),
            "-vn", "-c:a", "aac", "-b:a", "48k", "-ac", "1", str(dest),
            stdout=asyncio.subprocess.DEVNULL,
            stderr=asyncio.subprocess.PIPE,
        )
        _out, err = await asyncio.wait_for(proc.communicate(), CONVERT_TIMEOUT)
    except (OSError, asyncio.TimeoutError) as exc:
        _LOGGER.warning("Voice conversion failed (%s); sending the original", exc)
        dest.unlink(missing_ok=True)
        return str(src)
    if proc.returncode != 0 or not dest.is_file() or dest.stat().st_size == 0:
        _LOGGER.warning(
            "ffmpeg could not convert %s: %s", src.name, (err or b"").decode(errors="replace").strip()
        )
        dest.unlink(missing_ok=True)
        return str(src)
    src.unlink(missing_ok=True)
    return str(dest)
