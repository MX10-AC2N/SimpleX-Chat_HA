"""Per-conversation prefs (pin/mute/archive/quick replies) and the health panel."""
import asyncio
import os
import sys
import tempfile
import types
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import ha_stubs  # noqa: E402

ha_stubs.install()

from custom_components.simplex import prefs as prefs_mod  # noqa: E402
from custom_components.simplex import ws_api  # noqa: E402
from custom_components.simplex.const import DOMAIN  # noqa: E402
from custom_components.simplex.storage import directory_stats  # noqa: E402


def run(coro):
    return asyncio.new_event_loop().run_until_complete(coro)


class _Conn:
    def __init__(self):
        self.result = self.error = None

    def send_result(self, _id, payload):
        self.result = payload

    def send_error(self, _id, code, message):
        self.error = (code, message)


class TestPrefs(unittest.TestCase):
    def setUp(self):
        from homeassistant.helpers.storage import Store

        Store._mem.clear()
        self.hass = types.SimpleNamespace(data={})

    def test_set_and_get(self):
        conn = _Conn()
        msg = {"id": 1, "chat_ref": "@3", "pinned": True, "replies": [" OK ", "OK", "", "Merci"]}
        run(ws_api.ws_prefs_set(self.hass, conn, msg))
        self.assertTrue(conn.result["pinned"])
        self.assertEqual(conn.result["replies"], ["OK", "Merci"])
        p = run(prefs_mod.async_get_prefs(self.hass))
        self.assertFalse(p.get("@3")["muted"])

    def test_display_name(self):
        conn = _Conn()
        run(ws_api.ws_prefs_set(self.hass, conn, {"id": 1, "chat_ref": "@3", "display_name": "  Papa "}))
        self.assertEqual(conn.result["display_name"], "Papa")
        run(ws_api.ws_prefs_set(self.hass, conn, {"id": 2, "chat_ref": "@3", "display_name": ""}))
        p = run(prefs_mod.async_get_prefs(self.hass))
        self.assertEqual(p.all(), {})

    def test_defaults_are_dropped(self):
        conn = _Conn()
        run(ws_api.ws_prefs_set(self.hass, conn, {"id": 1, "chat_ref": "#2", "muted": True}))
        run(ws_api.ws_prefs_set(self.hass, conn, {"id": 2, "chat_ref": "#2", "muted": False}))
        p = run(prefs_mod.async_get_prefs(self.hass))
        self.assertEqual(p.all(), {})

    def test_persisted_and_reloaded(self):
        run(ws_api.ws_prefs_set(self.hass, _Conn(), {"id": 1, "chat_ref": "@1", "archived": True}))
        fresh = types.SimpleNamespace(data={})
        p = run(prefs_mod.async_get_prefs(fresh))
        self.assertTrue(p.get("@1")["archived"])

    def test_reply_limit(self):
        conn = _Conn()
        run(ws_api.ws_prefs_set(self.hass, conn, {"id": 1, "chat_ref": "@1", "replies": [str(i) for i in range(40)]}))
        self.assertEqual(len(conn.result["replies"]), prefs_mod.MAX_REPLIES)


class TestHealth(unittest.TestCase):
    def test_directory_stats(self):
        with tempfile.TemporaryDirectory() as d:
            open(os.path.join(d, "a.bin"), "wb").write(b"x" * 100)
            open(os.path.join(d, ".hidden"), "wb").write(b"y")
            s = directory_stats(d)
            self.assertEqual((s["files"], s["bytes"], s["exists"]), (1, 100, True))
        self.assertFalse(directory_stats("/nonexistent-simplex")["exists"])

    def test_health_report(self):
        class Client:
            connected = True
            last_error = {"message": "boom"}

        with tempfile.TemporaryDirectory() as d:
            data = {
                "client": Client(),
                "targets": {"bob": {"type": "contact"}, "fam": {"type": "group"}},
                "inbox_dir": d,
                "outbox_dir": d,
                "recorder_port": 8443,
                "recorder_running": True,
            }
            hass = types.SimpleNamespace(
                data={DOMAIN: {"e1": data}},
                config_entries=types.SimpleNamespace(
                    async_get_entry=lambda eid: types.SimpleNamespace(options={"retention_days": 7}),
                ),
                async_add_executor_job=lambda f, *a: _done(f(*a)),
            )
            conn = _Conn()
            run(ws_api.ws_health(hass, conn, {"id": 1, "type": "simplex/health"}))
            e = conn.result["entries"][0]
            self.assertTrue(e["connected"])
            self.assertEqual((e["contacts"], e["groups"], e["retention_days"]), (1, 1, 7))
            self.assertEqual(e["last_error"], "boom")

    def test_admin_only(self):
        self.assertTrue(getattr(ws_api.ws_health, "_ws_require_admin", False))
        self.assertTrue(getattr(ws_api.ws_cleanup, "_ws_require_admin", False))


async def _done(v):
    return v


if __name__ == "__main__":
    unittest.main()
