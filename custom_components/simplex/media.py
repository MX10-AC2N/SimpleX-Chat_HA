"""Preview thumbnails for pictures and videos sent through SimpleX.

SimpleX's `image` and `video` message contents carry a mandatory small
preview: a `data:image/jpg;base64,...` URI of at most ~10 kB. A message
without it is rejected by the CLI. Pillow (shipped with Home Assistant) is
used to build a real thumbnail; when it cannot read the file (HEIC, a video,
Pillow missing) a neutral placeholder is sent, so the file is still delivered.
"""

from __future__ import annotations

import base64
import io
import logging

_LOGGER = logging.getLogger(__name__)

MAX_PREVIEW_BYTES = 10_000
_PREFIX = "data:image/jpg;base64,"
_PLACEHOLDER_JPEG = "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/2wBDARUXFx4aHjshITt8U0ZTfHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHz/wAARCAAgACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwAooooAKKKKACiiigAooooA/9k="
PLACEHOLDER_PREVIEW = _PREFIX + _PLACEHOLDER_JPEG


def build_preview(path: str) -> str:
    """Return a preview data URI for the picture at `path` (blocking; run in an executor)."""
    try:
        from PIL import Image, ImageOps  # noqa: PLC0415

        with Image.open(path) as img:
            img = ImageOps.exif_transpose(img)
            img.thumbnail((128, 128))
            img = img.convert("RGB")
            for quality in (60, 45, 30, 20):
                buf = io.BytesIO()
                img.save(buf, "JPEG", quality=quality)
                if len(buf.getvalue()) <= MAX_PREVIEW_BYTES:
                    return _PREFIX + base64.b64encode(buf.getvalue()).decode("ascii")
    except Exception as err:  # noqa: BLE001 - any failure falls back to the placeholder
        _LOGGER.debug("Cannot build a preview for %s (%s); using a placeholder", path, err)
    return PLACEHOLDER_PREVIEW
