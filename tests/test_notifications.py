"""Auto-mentions in notifications and the persistent-notification mirror."""
import asyncio
import os
import sys
import types
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import ha_stubs  # noqa: E402

ha_stubs.install()

from custom_components.simplex import notifications as n  # noqa: E402
from custom_components.simplex.websocket_client import SimplexWsError  # noqa: E402


class FakeClient:
    connected = True

    def __init__(self, members=None, fail_members=False):
        self.members = members or []
        self.fail_members = fail_members
        self.sent = []

    async def list_group_members(self, gid):
        if self.fail_members:
            raise SimplexWsError("boom")
        return self.members

    async def prepare_mentions(self, gid, text, names):
        return text.replace("@Jean Dupont", "@'Jean Dupont'"), {x: 7 for x in names}

    async def send_text(self, chat_ref, text, mentions=None):
        self.sent.append((chat_ref, text, mentions))


MEMBERS = [{"localDisplayName": "Paul"}, {"localDisplayName": "Jean Dupont"}]


class TestHelpers(unittest.TestCase):
    def test_candidates(self):
        self.assertEqual(n.mention_candidates("hi @Paul and @'Jean Dupont', mail a@b.c @Paul"), ["Paul", "Jean Dupont"])
        self.assertEqual(n.mention_candidates("no mention, a@b.com"), [])

    def test_format(self):
        self.assertEqual(n.format_notification("Door *open*", "Front door"), "🔔 *Door open*\nFront door")
        self.assertEqual(n.format_notification(None, "Just text"), "🔔 Just text")
        self.assertLessEqual(len(n.format_notification("t", "x" * 9000)), 4000)


class TestAutoMentions(unittest.TestCase):
    def run_send(self, client, ref, text):
        asyncio.run(n.send_with_auto_mentions(client, ref, text))
        return client.sent

    def test_group_member_is_mentioned(self):
        sent = self.run_send(FakeClient(MEMBERS), "#5", "@Paul door open")
        self.assertEqual(sent, [("#5", "@Paul door open", {"Paul": 7})])

    def test_unknown_name_stays_plain(self):
        sent = self.run_send(FakeClient(MEMBERS), "#5", "@Nobody door open")
        self.assertEqual(sent, [("#5", "@Nobody door open", None)])

    def test_contact_never_looks_up_members(self):
        sent = self.run_send(FakeClient(MEMBERS, fail_members=True), "@3", "@Paul hi")
        self.assertEqual(sent, [("@3", "@Paul hi", None)])

    def test_member_lookup_failure_does_not_lose_the_message(self):
        sent = self.run_send(FakeClient(fail_members=True), "#5", "@Paul hi")
        self.assertEqual(sent, [("#5", "@Paul hi", None)])


class TestMirror(unittest.TestCase):
    def setUp(self):
        self.callbacks = []
        pn = types.ModuleType("homeassistant.components.persistent_notification")
        pn.async_register_callback = lambda hass, cb: self.callbacks.append(cb) or (lambda: None)
        comps = sys.modules.setdefault("homeassistant.components", types.ModuleType("homeassistant.components"))
        comps.persistent_notification = pn
        sys.modules["homeassistant.components.persistent_notification"] = pn

    def test_disabled_without_targets(self):
        entry = types.SimpleNamespace(options={}, entry_id="e")
        self.assertIsNone(asyncio.run(n.async_setup_mirror(object(), entry)))

    def test_added_notification_is_forwarded_once_and_own_ones_are_skipped(self):
        from custom_components.simplex.const import DOMAIN
        from custom_components.simplex.targets import SimplexTargetRegistry

        client = FakeClient()
        registry = SimplexTargetRegistry({"alice": {"chat_ref": "@1", "name": "Alice", "type": "contact"}})
        tasks = []
        listeners = []
        hass = types.SimpleNamespace(
            data={DOMAIN: {"e": {"client": client, "registry": registry}}},
            async_create_task=lambda coro: tasks.append(coro),
            bus=types.SimpleNamespace(async_listen=lambda name, cb: listeners.append((name, cb)) or (lambda: None)),
        )
        entry = types.SimpleNamespace(options={"mirror_targets": ["alice", "ghost"]}, entry_id="e")

        async def go():
            unsub = await n.async_setup_mirror(hass, entry)
            self.assertTrue(callable(unsub))
            cb = self.callbacks[0]
            cb(types.SimpleNamespace(value="current"), {"a": {"message": "old"}})
            cb(types.SimpleNamespace(value="updated"), {"a": {"message": "upd"}})
            cb(types.SimpleNamespace(value="added"), {"simplex_error": {"message": "own"}})
            cb(types.SimpleNamespace(value="added"), {"b": {"title": "Alarm", "message": "Smoke"}})
            self.assertEqual(listeners[0][0], "call_service")
            ev = lambda dom, svc, data: types.SimpleNamespace(data={"domain": dom, "service": svc, "service_data": data})
            listeners[0][1](ev("notify", "mobile_app_pixel", {"title": "Porte", "message": "Ouverte"}))
            listeners[0][1](ev("notify", "mobile_app_pixel", {"message": "clear_notification"}))
            for t in tasks:
                await t

        asyncio.run(go())
        self.assertEqual(
            client.sent,
            [
                ("@1", "🔔 upd", None),  # same id re-created: HA reports "updated"
                ("@1", "🔔 *Alarm*\nSmoke", None),
                ("@1", "🔔 *Porte*\nOuverte", None),
            ],
        )

    def test_service_notification_filters(self):
        f = n.service_notification
        self.assertEqual(f("notify", "notify", {"message": "Hi"}), "🔔 Hi")
        self.assertIsNone(f("light", "turn_on", {"message": "x"}))
        self.assertIsNone(f("notify", "persistent_notification", {"message": "x"}))
        self.assertIsNone(f("notify", "simplex_alice", {"message": "x"}))
        self.assertIsNone(f("notify", "send_message", {"entity_id": "notify.simplex_alice", "message": "x"}))
        self.assertIsNone(f("notify", "mobile_app_a", {"message": "request_location_update"}))
        self.assertIsNone(f("notify", "mobile_app_a", {"message": "command_webview"}))
        self.assertIsNone(f("notify", "notify", {"message": "  "}))


if __name__ == "__main__":
    unittest.main()
