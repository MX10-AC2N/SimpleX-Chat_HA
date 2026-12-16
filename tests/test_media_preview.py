"""Pictures and videos need a thumbnail in the SimpleX message content."""
import asyncio
import json
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import ha_stubs  # noqa: E402

ha_stubs.install()

from custom_components.simplex.media import (  # noqa: E402
    MAX_PREVIEW_BYTES,
    PLACEHOLDER_PREVIEW,
    build_preview,
)
from custom_components.simplex.websocket_client import SimplexWsClient  # noqa: E402


def _client():
    cmds = []
    client = SimplexWsClient("ws://test", asyncio.new_event_loop())

    async def fake_rpc(cmd, timeout=30.0):
        cmds.append(cmd)
        return {"type": "ok"}

    client._rpc_cmd = fake_rpc  # type: ignore[method-assign]
    return client, cmds


def _sent(cmd):
    return json.loads(cmd.split(" json ", 1)[1])[0]["msgContent"]


class TestPreview(unittest.TestCase):
    def test_unreadable_file_gets_placeholder(self):
        self.assertEqual(build_preview("/nonexistent.jpg"), PLACEHOLDER_PREVIEW)

    def test_real_picture_gets_small_thumbnail(self):
        try:
            from PIL import Image
        except ImportError:
            self.skipTest("Pillow not installed")
        with tempfile.TemporaryDirectory() as d:
            path = os.path.join(d, "p.jpg")
            Image.effect_noise((1600, 1200), 80).convert("RGB").save(path)
            uri = build_preview(path)
        self.assertTrue(uri.startswith("data:image/jpg;base64,"))
        self.assertLessEqual(len(uri), MAX_PREVIEW_BYTES * 4 // 3 + 40)

    def test_image_message_carries_preview(self):
        client, cmds = _client()
        asyncio.new_event_loop().run_until_complete(
            client.send_file("@1", "/nonexistent.jpg", content_type="image")
        )
        content = _sent(cmds[0])
        self.assertEqual(content["type"], "image")
        self.assertTrue(content["image"].startswith("data:image/jpg;base64,"))

    def test_video_message_carries_preview_and_duration(self):
        client, cmds = _client()
        asyncio.new_event_loop().run_until_complete(
            client.send_file("@1", "/nonexistent.mp4", content_type="video", duration=7)
        )
        content = _sent(cmds[0])
        self.assertEqual(content["type"], "video")
        self.assertEqual(content["duration"], 7)
        self.assertIn("image", content)

    def test_plain_file_has_no_preview(self):
        client, cmds = _client()
        asyncio.new_event_loop().run_until_complete(
            client.send_file("@1", "/x.pdf", content_type="file")
        )
        self.assertNotIn("image", _sent(cmds[0]))


if __name__ == "__main__":
    unittest.main()


class TestMappingPreview(unittest.TestCase):
    def test_image_item_exposes_preview(self):
        from custom_components.simplex.mapping import normalize_chat_item

        item = {
            "chatInfo": {"type": "direct", "contact": {"contactId": 1, "localDisplayName": "Julien"}},
            "chatItem": {
                "chatDir": {"type": "directSnd"},
                "meta": {"itemId": 5, "itemTs": "2026-12-16T07:38:00Z", "itemStatus": {"type": "sndSent"}},
                "content": {"type": "sndMsgContent", "msgContent": {
                    "type": "image", "text": "", "image": "data:image/jpg;base64,AAAA"}},
                "file": {"fileId": 3, "fileName": "a.jpg", "fileSize": 10},
            },
        }
        out = normalize_chat_item(item, {"julien": {"chat_ref": "@1"}})
        self.assertIsNotNone(out)
        self.assertEqual(out["file"]["preview"], "data:image/jpg;base64,AAAA")
