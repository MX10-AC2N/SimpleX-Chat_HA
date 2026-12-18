"""Voice uploads are converted to AAC/m4a when ffmpeg is available."""
import asyncio
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from unittest import mock

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import ha_stubs  # noqa: E402

ha_stubs.install()

from custom_components.simplex import audio  # noqa: E402


def _run(coro):
    return asyncio.new_event_loop().run_until_complete(coro)


class TestEnsureM4a(unittest.TestCase):
    def test_playable_extensions_are_untouched(self):
        self.assertEqual(_run(audio.ensure_m4a("/x/voice.m4a")), "/x/voice.m4a")

    def test_without_ffmpeg_original_is_kept(self):
        with mock.patch.object(audio.shutil, "which", return_value=None):
            self.assertEqual(_run(audio.ensure_m4a("/x/voice.webm")), "/x/voice.webm")

    @unittest.skipUnless(shutil.which("ffmpeg"), "ffmpeg not installed")
    def test_webm_is_converted(self):
        with tempfile.TemporaryDirectory() as d:
            src = os.path.join(d, "rec.webm")
            subprocess.run(
                ["ffmpeg", "-loglevel", "error", "-f", "lavfi", "-i", "sine=duration=1",
                 "-c:a", "libopus", src],
                check=True,
            )
            out = _run(audio.ensure_m4a(src))
            self.assertTrue(out.endswith(".m4a"))
            self.assertTrue(os.path.getsize(out) > 0)
            self.assertFalse(os.path.exists(src))

    @unittest.skipUnless(shutil.which("ffmpeg"), "ffmpeg not installed")
    def test_corrupt_file_falls_back_to_original(self):
        with tempfile.TemporaryDirectory() as d:
            src = os.path.join(d, "bad.webm")
            open(src, "wb").write(b"not audio")
            self.assertEqual(_run(audio.ensure_m4a(src)), src)
            self.assertTrue(os.path.exists(src))
            self.assertFalse(os.path.exists(os.path.join(d, "bad.m4a")))


if __name__ == "__main__":
    unittest.main()
