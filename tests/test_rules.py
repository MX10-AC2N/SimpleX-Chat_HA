"""Notification rules: validation, matching and the engine wiring."""
import asyncio
import os
import sys
import types
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import ha_stubs  # noqa: E402

ha_stubs.install()

from custom_components.simplex import rules as r  # noqa: E402
from custom_components.simplex import ws_api  # noqa: E402
from custom_components.simplex.const import DOMAIN  # noqa: E402
from custom_components.simplex.targets import SimplexTargetRegistry  # noqa: E402


def rule(**kw):
    base = {"name": "R", "source": "all", "targets": ["@1"]}
    base.update(kw)
    return r.clean_rule(base)


class TestClean(unittest.TestCase):
    def test_defaults(self):
        x = rule()
        self.assertTrue(x["enabled"])
        self.assertEqual(x["targets"], ["@1"])
        self.assertTrue(x["id"])

    def test_rejects_bad_input(self):
        for bad in (
            {"source": "x", "targets": ["@1"]},
            {"source": "all", "targets": []},
            {"source": "all", "targets": ["bob"]},
            {"source": "state", "targets": ["@1"], "entity_id": "nope"},
        ):
            with self.assertRaises(ValueError):
                r.clean_rule(bad)

    def test_targets_deduplicated(self):
        self.assertEqual(rule(targets=["@1", "@1", "#2"])["targets"], ["@1", "#2"])


class TestMatching(unittest.TestCase):
    def test_bell(self):
        self.assertEqual(r.bell_text(rule(), {"title": "A", "message": "B"}), "🔔 *A*\nB")
        self.assertIsNone(r.bell_text(rule(source="notify"), {"message": "B"}))
        self.assertIsNone(r.bell_text(rule(enabled=False), {"message": "B"}))
        self.assertIsNone(r.bell_text(rule(contains="porte"), {"message": "fenêtre"}))
        self.assertIsNotNone(r.bell_text(rule(contains="PORTE"), {"message": "la porte"}))

    def test_service(self):
        self.assertEqual(r.service_text(rule(), "notify", "mobile_app_x", {"message": "Hi"}), "🔔 Hi")
        self.assertIsNone(r.service_text(rule(source="bell"), "notify", "mobile_app_x", {"message": "Hi"}))
        self.assertIsNone(r.service_text(rule(), "notify", "mobile_app_x", {"message": "clear_notification"}))

    def test_state(self):
        s = rule(source="state", entity_id="binary_sensor.door", to_state="on", message="Porte {old} -> {state}")
        self.assertEqual(r.state_text(s, "binary_sensor.door", "off", "on", "Porte"), "Porte off -> on")
        self.assertIsNone(r.state_text(s, "binary_sensor.door", "on", "off", "Porte"))
        self.assertIsNone(r.state_text(s, "binary_sensor.other", "off", "on", "x"))
        self.assertIsNone(r.state_text(s, "binary_sensor.door", "off", "unavailable", "x"))
        d = rule(source="state", entity_id="lock.front")
        self.assertEqual(r.state_text(d, "lock.front", "locked", "unlocked", "Entrée"), "🏠 Entrée: unlocked")
        bad = rule(source="state", entity_id="lock.front", message="{oops} {state")
        self.assertIsNotNone(r.state_text(bad, "lock.front", "a", "b", "n"))


class FakeClient:
    connected = True

    def __init__(self):
        self.sent = []

    async def send_text(self, ref, text, mentions=None):
        self.sent.append((ref, text))


class TestEngine(unittest.TestCase):
    def setUp(self):
        from homeassistant.helpers.storage import Store

        Store._mem.clear()
        self.cbs = []
        pn = types.ModuleType("homeassistant.components.persistent_notification")
        pn.async_register_callback = lambda hass, cb: self.cbs.append(cb) or (lambda: None)
        comps = sys.modules.setdefault("homeassistant.components", types.ModuleType("homeassistant.components"))
        comps.persistent_notification = pn
        sys.modules["homeassistant.components.persistent_notification"] = pn

    def _hass(self, client):
        self.tasks, self.listeners = [], {}
        registry = SimplexTargetRegistry({"alice": {"chat_ref": "@1", "name": "Alice", "type": "contact"}})
        return types.SimpleNamespace(
            data={DOMAIN: {"e": {"client": client, "registry": registry}}},
            async_create_task=lambda c: self.tasks.append(c),
            bus=types.SimpleNamespace(async_listen=lambda n, cb: self.listeners.setdefault(n, cb) and (lambda: None)),
        )

    def test_migration_and_delivery(self):
        client = FakeClient()
        hass = self._hass(client)
        entry = types.SimpleNamespace(options={"mirror_targets": ["alice", "ghost"], "mirror_services": True}, entry_id="e")

        async def go():
            await r.async_setup_rules(hass, entry)
            store = await r.async_get_rules(hass)
            self.assertEqual([x["targets"] for x in store.rules("e")], [["@1"]])
            cb = self.cbs[0]
            cb(types.SimpleNamespace(value="current"), {"a": {"message": "old"}})
            cb(types.SimpleNamespace(value="updated"), {"a": {"message": "upd"}})
            cb(types.SimpleNamespace(value="added"), {"simplex_x": {"message": "own"}})
            ev = lambda d: types.SimpleNamespace(data=d)
            self.listeners["call_service"](ev({"domain": "notify", "service": "mobile_app_p", "service_data": {"title": "T", "message": "M"}}))
            await store.async_upsert("e", {"name": "porte", "source": "state", "entity_id": "binary_sensor.door", "targets": ["@1"], "to_state": "on"})
            st = lambda s: types.SimpleNamespace(state=s, attributes={"friendly_name": "Porte"})
            self.listeners["state_changed"](ev({"entity_id": "binary_sensor.door", "old_state": st("off"), "new_state": st("on")}))
            self.listeners["state_changed"](ev({"entity_id": "binary_sensor.other", "old_state": st("off"), "new_state": st("on")}))
            for t in self.tasks:
                await t

        asyncio.run(go())
        self.assertEqual(
            client.sent,
            [("@1", "🔔 upd"), ("@1", "🔔 *T*\nM"), ("@1", "🏠 Porte: on")],
        )

    def test_quiet_window_helpers(self):
        from datetime import datetime

        rule = {"quiet_start": "22:00", "quiet_end": "07:00"}
        at = lambda h, m=0: datetime(2026, 1, 1, h, m)
        self.assertTrue(r.in_quiet(rule, at(23)))
        self.assertTrue(r.in_quiet(rule, at(6, 59)))
        self.assertFalse(r.in_quiet(rule, at(7)))
        self.assertFalse(r.in_quiet(rule, at(12)))
        self.assertFalse(r.in_quiet({"quiet_start": "08:00", "quiet_end": "08:00"}, at(8)))
        self.assertTrue(r.in_quiet({"quiet_start": "13:00", "quiet_end": "14:00"}, at(13, 30)))
        with self.assertRaises(ValueError):
            r.clean_rule({"targets": ["@1"], "quiet_start": "25:00", "quiet_end": "07:00"})
        self.assertEqual(r.clean_rule({"targets": ["@1"], "cooldown": "9999"})["cooldown"], r.MAX_COOLDOWN)

    def test_quiet_hours_hold_urgent_and_digest(self):
        from datetime import datetime

        client = FakeClient()
        hass = self._hass(client)
        entry = types.SimpleNamespace(options={}, entry_id="e")
        ticks = []
        evmod = sys.modules["homeassistant.helpers.event"]
        saved = evmod.async_track_time_interval
        evmod.async_track_time_interval = lambda h, action, interval: ticks.append(action) or (lambda: None)
        clock = {"now": datetime(2026, 1, 1, 23, 0)}
        saved_now, r._now = r._now, lambda: clock["now"]

        async def go():
            await r.async_setup_rules(hass, entry)
            store = await r.async_get_rules(hass)
            await store.async_set("e", [
                r.clean_rule({"id": "calm", "name": "calm", "targets": ["@1"], "contains": "froid", "quiet_start": "22:00", "quiet_end": "07:00"}),
                r.clean_rule({"id": "urg", "name": "urg", "targets": ["@1"], "contains": "alarme", "quiet_start": "22:00", "quiet_end": "07:00", "urgent": True}),
                r.clean_rule({"id": "drop", "name": "drop", "targets": ["@1"], "contains": "bruit", "quiet_start": "22:00", "quiet_end": "07:00", "quiet_mode": "drop"}),
            ], migrated=True)
            cb = self.cbs[0]
            for i, msg in enumerate(["froid 1", "froid 2", "alarme", "bruit"]):
                cb(types.SimpleNamespace(value="added"), {f"n{i}": {"message": msg}})
            for t in self.tasks:
                await t
            self.tasks.clear()
            sent_at_night = list(client.sent)
            await ticks[0]()  # still quiet: nothing
            clock["now"] = datetime(2026, 1, 2, 7, 1)
            await ticks[0]()  # morning: digest
            return sent_at_night

        try:
            night = asyncio.run(go())
        finally:
            evmod.async_track_time_interval = saved
            r._now = saved_now
        self.assertEqual(night, [("@1", "🔔 alarme")])
        self.assertEqual(len(client.sent), 2)
        self.assertIn("2 notifications", client.sent[1][1])
        self.assertIn("froid 1", client.sent[1][1])

    def test_repeat_grouping(self):
        client = FakeClient()
        hass = self._hass(client)
        entry = types.SimpleNamespace(options={}, entry_id="e")

        async def go():
            await r.async_setup_rules(hass, entry)
            store = await r.async_get_rules(hass)
            await store.async_set("e", [r.clean_rule({"id": "a", "name": "a", "targets": ["@1"], "cooldown": 10})], migrated=True)
            for _ in range(3):
                self.cbs[0](types.SimpleNamespace(value="added"), {"n": {"message": "porte"}})
            for t in self.tasks:
                await t
            return list(store.log)

        log = asyncio.run(go())
        self.assertEqual(client.sent, [("@1", "🔔 porte")])
        self.assertTrue(log[0]["outcome"].startswith("regroupée"))

    def test_activity_log(self):
        client = FakeClient()
        hass = self._hass(client)
        entry = types.SimpleNamespace(options={"mirror_targets": ["alice"]}, entry_id="e")

        async def go():
            await r.async_setup_rules(hass, entry)
            store = await r.async_get_rules(hass)
            self.cbs[0](types.SimpleNamespace(value="added"), {"n1": {"message": "hello"}})
            await store.async_set("e", [], migrated=True)  # no rule left
            self.cbs[0](types.SimpleNamespace(value="added"), {"n2": {"message": "bye"}})
            for t in self.tasks:
                await t
            return list(store.log)

        log = asyncio.run(go())
        self.assertEqual([(e["label"], e["outcome"]) for e in log], [("n2", "no rule matches"), ("n1", "sent")])
        self.assertTrue(log[1]["ok"])

    def test_migration_runs_once(self):
        hass = self._hass(FakeClient())
        entry = types.SimpleNamespace(options={"mirror_targets": ["alice"]}, entry_id="e")

        async def go():
            await r.async_setup_rules(hass, entry)
            store = await r.async_get_rules(hass)
            await store.async_delete("e", store.rules("e")[0]["id"])
            await r.async_setup_rules(hass, entry)
            return store.rules("e")

        self.assertEqual(asyncio.run(go()), [])

    def test_send_reports_failures(self):
        hass = self._hass(types.SimpleNamespace(connected=False))
        self.assertEqual(asyncio.run(r.async_send_to_chats(hass, "e", ["@1"], "x")), ["bridge not connected"])


class _Conn:
    result = error = None

    def send_result(self, _i, p):
        self.result = p

    def send_error(self, _i, c, m):
        self.error = (c, m)


class TestWs(unittest.TestCase):
    def test_save_list_delete_test(self):
        from homeassistant.helpers.storage import Store

        Store._mem.clear()
        client = FakeClient()
        hass = types.SimpleNamespace(data={DOMAIN: {"e": {"client": client}}})
        run = lambda c: asyncio.new_event_loop().run_until_complete(c)
        c = _Conn()
        run(ws_api.ws_rules_save(hass, c, {"id": 1, "rule": {"name": "x", "source": "all", "targets": ["@1"]}}))
        rid = c.result["rule"]["id"]
        run(ws_api.ws_rules_save(hass, c, {"id": 2, "rule": {"id": rid, "name": "y", "source": "bell", "targets": ["#2"]}}))
        self.assertEqual([(x["name"], x["targets"]) for x in c.result["rules"]], [("y", ["#2"])])
        run(ws_api.ws_rules_save(hass, c, {"id": 3, "rule": {"source": "all", "targets": []}}))
        self.assertEqual(c.error[0], "invalid_rule")
        run(ws_api.ws_rules_test(hass, c, {"id": 4, "targets": ["@1"]}))
        self.assertTrue(c.result["ok"])
        self.assertIn("Test", client.sent[0][1])
        run(ws_api.ws_rules_delete(hass, c, {"id": 5, "rule_id": rid}))
        self.assertEqual(c.result["rules"], [])

    def test_admin_only(self):
        for f in (ws_api.ws_rules_list, ws_api.ws_rules_save, ws_api.ws_rules_delete, ws_api.ws_rules_test):
            self.assertTrue(getattr(f, "_ws_require_admin", False))


if __name__ == "__main__":
    unittest.main()
