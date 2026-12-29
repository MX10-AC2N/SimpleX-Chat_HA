"""Chat commands (/stop_chauffage) and threshold rules."""
import asyncio
import os
import sys
import time
import types
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import ha_stubs  # noqa: E402

ha_stubs.install()

from custom_components.simplex import commands as cm  # noqa: E402
from custom_components.simplex import rules as r  # noqa: E402
from custom_components.simplex import ws_api  # noqa: E402
from custom_components.simplex.const import DOMAIN, EVENT_MESSAGE_RECEIVED  # noqa: E402


def cmd(**kw):
    base = {"command": "/Stop_Chauffage", "service": "climate.turn_off", "entity_id": "climate.house", "allowed": ["@1"]}
    base.update(kw)
    return cm.clean_command(base)


class TestClean(unittest.TestCase):
    def test_ok(self):
        c = cmd()
        self.assertEqual((c["command"], c["enabled"], c["allowed"]), ("stop_chauffage", True, ["@1"]))

    def test_rejects(self):
        for bad in (
            {"command": "bad name"},
            {"command": "aide"},
            {"service": "nodot"},
            {"allowed": []},
            {"allowed": ["#2"]},
            {"data": "{oops"},
            {"data": "[1]"},
        ):
            with self.assertRaises(ValueError, msg=bad):
                cmd(**bad)

    def test_parse(self):
        self.assertEqual(cm.parse_command("/Stop_Chauffage now"), "stop_chauffage")
        for t in ("stop", "/", "/ x", "/bad-name", "", None):
            self.assertIsNone(cm.parse_command(t))

    def test_payload(self):
        d, s, data = cm.service_payload(cmd(data='{"hvac_mode": "off"}', entity_id="climate.a, climate.b"))
        self.assertEqual((d, s, data), ("climate", "turn_off", {"hvac_mode": "off", "entity_id": ["climate.a", "climate.b"]}))

    def test_fresh(self):
        now = time.time()
        self.assertTrue(cm.is_fresh(None))
        self.assertTrue(cm.is_fresh("garbage"))
        self.assertTrue(cm.is_fresh(time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(now - 30)), now))
        self.assertFalse(cm.is_fresh(time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(now - 3600)), now))

    def test_help(self):
        cs = [cmd(description="Arrêt"), cmd(command="x", allowed=["@2"]), cmd(command="y", enabled=False)]
        txt = cm.help_text(cs, "@1")
        self.assertIn("/stop_chauffage — Arrêt", txt)
        self.assertNotIn("/x", txt)
        self.assertNotIn("/y", txt)


class FakeClient:
    connected = True

    def __init__(self):
        self.sent = []

    async def send_text(self, ref, text, mentions=None):
        self.sent.append((ref, text))


class FakeServices:
    def __init__(self, fail=False, known=True):
        self.calls, self.fail, self.known = [], fail, known

    def has_service(self, d, s):
        return self.known

    async def async_call(self, d, s, data, blocking=False):
        if self.fail:
            raise RuntimeError("boom")
        self.calls.append((d, s, data, blocking))


class TestEngine(unittest.TestCase):
    def _setup(self, **svc):
        from homeassistant.helpers.storage import Store

        Store._mem.clear()
        self.client, self.tasks, self.listeners = FakeClient(), [], {}
        self.hass = types.SimpleNamespace(
            data={DOMAIN: {"e": {"client": self.client}}},
            services=FakeServices(**svc),
            async_create_task=lambda c: self.tasks.append(c),
            bus=types.SimpleNamespace(async_listen=lambda n, cb: self.listeners.setdefault(n, cb) and (lambda: None)),
        )
        self.store = r.RulesStore(self.hass)
        return types.SimpleNamespace(entry_id="e")

    def _msg(self, text, ref="@1", **kw):
        d = {"entry_id": "e", "direction": "incoming", "type": "contact", "chat_ref": ref, "text": text, "timestamp": None}
        d.update(kw)
        self.listeners[EVENT_MESSAGE_RECEIVED](types.SimpleNamespace(data=d))

    def _drain(self):
        async def go():
            for t in list(self.tasks):
                await t

        asyncio.run(go())
        self.tasks.clear()

    def test_run_allowed_command(self):
        entry = self._setup()
        asyncio.run(self.store.async_upsert_command("e", {"command": "stop_chauffage", "service": "climate.turn_off", "entity_id": "climate.house", "allowed": ["@1"], "reply": "🔥 Chauffage arrêté"}))
        cm.async_setup_commands(self.hass, entry, self.store)
        self._msg("/stop_chauffage")
        self._drain()
        self.assertEqual(self.hass.services.calls, [("climate", "turn_off", {"entity_id": "climate.house"}, True)])
        self.assertEqual(self.client.sent, [("@1", "🔥 Chauffage arrêté")])

    def test_ignored_cases(self):
        entry = self._setup()
        asyncio.run(self.store.async_upsert_command("e", {"command": "go", "service": "script.turn_on", "allowed": ["@1"]}))
        cm.async_setup_commands(self.hass, entry, self.store)
        self._msg("/go", ref="@9")  # not allowed
        self._msg("/go", direction="outgoing")
        self._msg("/go", type="group", chat_ref="#1")
        self._msg("/go", timestamp="2020-01-01T00:00:00Z")  # replayed old message
        self._msg("/unknown")
        self._msg("go")
        self._drain()
        self.assertEqual(self.hass.services.calls, [])
        self.assertEqual(self.client.sent, [])

    def test_debounce_and_help_and_failure(self):
        entry = self._setup(fail=True)
        asyncio.run(self.store.async_upsert_command("e", {"command": "go", "service": "script.turn_on", "allowed": ["@1"], "description": "Go"}))
        cm.async_setup_commands(self.hass, entry, self.store)
        self._msg("/go")
        self._msg("/go")  # duplicate event within 2 s
        self._msg("/aide")
        self._drain()
        texts = [t for _, t in self.client.sent]
        self.assertEqual(len(texts), 2)
        self.assertTrue(texts[0].startswith("❌ /go"))
        self.assertIn("/go — Go", texts[1])

    def test_activity_log_explains_ignored_commands(self):
        entry = self._setup()
        asyncio.run(self.store.async_upsert_command("e", {"command": "go", "service": "script.turn_on", "allowed": ["@1"]}))
        cm.async_setup_commands(self.hass, entry, self.store)
        self._msg("/go", ref="@9")
        self._msg("/nope")
        self._drain()
        outcomes = [e["outcome"] for e in self.store.log]
        self.assertTrue(any("n'est pas autorisé" in o for o in outcomes))
        self.assertTrue(any("inconnue" in o for o in outcomes))
        self.assertTrue(any(o.startswith("reçue de") for o in outcomes))
        self._msg("/go")
        self._drain()
        self.assertTrue(self.store.log[0]["ok"])

    def test_invisible_characters_are_ignored(self):
        self.assertEqual(cm.parse_command("\u200b/Chauffage_off\u200b"), "chauffage_off")
        self.assertEqual(cm.parse_command("／stop"), "stop")

    def test_timeout_is_reported(self):
        entry = self._setup()
        asyncio.run(self.store.async_upsert_command("e", {"command": "slow", "service": "script.turn_on", "allowed": ["@1"]}))

        async def hang(*a, **k):
            await asyncio.sleep(5)

        self.hass.services.async_call = hang
        old = cm.CALL_TIMEOUT
        cm.CALL_TIMEOUT = 0.05
        try:
            cm.async_setup_commands(self.hass, entry, self.store)
            self._msg("/slow")
            self._drain()
        finally:
            cm.CALL_TIMEOUT = old
        self.assertIn("délai dépassé", self.client.sent[0][1])

    def test_duplicate_command_rejected(self):
        self._setup()
        asyncio.run(self.store.async_upsert_command("e", {"command": "a", "service": "x.y", "allowed": ["@1"]}))
        with self.assertRaises(ValueError):
            asyncio.run(self.store.async_upsert_command("e", {"command": "a", "service": "x.z", "allowed": ["@1"]}))


class TestThreshold(unittest.TestCase):
    def rule(self, mode="below", **kw):
        base = dict(name="n", source="state", entity_id="sensor.out", targets=["@1"], mode=mode, threshold="-6", message="🥶 Grand froid : {state}° (seuil {threshold})")
        base.update(kw)
        return r.clean_rule(base)

    def test_below_fires_on_crossing_only(self):
        x = self.rule()
        self.assertEqual(r.state_text(x, "sensor.out", "-5.0", "-6.5", "T"), "🥶 Grand froid : -6.5° (seuil -6.0)")
        self.assertIsNone(r.state_text(x, "sensor.out", "-6.5", "-7.0", "T"))  # already below
        self.assertIsNone(r.state_text(x, "sensor.out", "2", "-5.9", "T"))
        self.assertIsNotNone(r.state_text(x, "sensor.out", "unavailable", "-9", "T"))

    def test_above_and_bad_values(self):
        x = self.rule("above", threshold="30,5")
        self.assertEqual(x["threshold"], 30.5)
        self.assertIsNotNone(r.state_text(x, "sensor.out", "29", "31", "T"))
        self.assertIsNone(r.state_text(x, "sensor.out", "31", "32", "T"))
        self.assertIsNone(r.state_text(x, "sensor.out", "29", "abc", "T"))
        with self.assertRaises(ValueError):
            self.rule(threshold="abc")
        with self.assertRaises(ValueError):
            self.rule(mode="sideways")

    def test_change_mode_unchanged(self):
        x = self.rule("change", to_state="on", threshold=None)
        self.assertIsNotNone(r.state_text(x, "sensor.out", "off", "on", "T"))
        self.assertIsNone(r.state_text(x, "sensor.out", "on", "off", "T"))


class TestWs(unittest.TestCase):
    def test_save_run_delete(self):
        from homeassistant.helpers.storage import Store

        Store._mem.clear()
        hass = types.SimpleNamespace(data={DOMAIN: {"e": {"client": FakeClient()}}}, services=FakeServices())

        class C:
            result = error = None

            def send_result(self, i, p):
                self.result = p

            def send_error(self, i, c, m):
                self.error = (c, m)

        run = lambda co: asyncio.new_event_loop().run_until_complete(co)
        c = C()
        run(ws_api.ws_commands_save(hass, c, {"id": 1, "command": {"command": "go", "service": "script.turn_on", "allowed": ["@1"]}}))
        cid = c.result["commands"][0]["id"]
        run(ws_api.ws_commands_save(hass, c, {"id": 2, "command": {"command": "bad name", "service": "a.b", "allowed": ["@1"]}}))
        self.assertEqual(c.error[0], "invalid_command")
        run(ws_api.ws_commands_run(hass, c, {"id": 3, "command_id": cid}))
        self.assertTrue(c.result["ok"])
        run(ws_api.ws_commands_delete(hass, c, {"id": 4, "command_id": cid}))
        self.assertEqual(c.result["commands"], [])

    def test_admin_only(self):
        for f in (ws_api.ws_commands_list, ws_api.ws_commands_save, ws_api.ws_commands_delete, ws_api.ws_commands_run):
            self.assertTrue(getattr(f, "_ws_require_admin", False))


if __name__ == "__main__":
    unittest.main()


class TestListenersAreCallbacks(unittest.TestCase):
    """A bus/dispatcher listener that is a plain `def` runs in an executor thread,
    where `hass.async_create_task` is forbidden: every sync listener needs @callback."""

    def test_sync_listeners_are_decorated(self):
        import pathlib
        import re

        base = pathlib.Path(__file__).resolve().parent.parent / "custom_components" / "simplex"
        for name in ("rules.py", "commands.py"):
            lines = (base / name).read_text().splitlines()
            for i, line in enumerate(lines):
                if re.match(r"\s+def _on_\w+\(", line):
                    self.assertIn("@callback", lines[i - 1], f"{name}:{i + 1} {line.strip()}")
