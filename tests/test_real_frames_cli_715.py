"""Mapping tests on REAL frames captured from SimpleX CLI 7.1.5.0.

Unlike tests/data/documented_event_frames.json (synthetic, built from the
official docs), these frames come from an actual daemon run of the bridge's
ws-validate suite (2026-12-07) and were anonymized. They pin the wire format
the integration really receives.
"""
from __future__ import annotations

import copy
import json
import os
import sys
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.dirname(HERE)]

import ha_stubs  # noqa: E402

ha_stubs.install()

from custom_components.simplex import mapping  # noqa: E402

with open(os.path.join(HERE, "data", "real_frames_cli_7.1.5.json"), encoding="utf-8") as f:
    FRAMES = json.load(f)["frames"]

TARGETS = {
    "alice": {"chat_ref": "@3", "name": "Alice", "type": "contact"},
    "famille": {"chat_ref": "#1", "name": "Famille", "type": "group"},
}


def resp(name):
    return copy.deepcopy(FRAMES[name]["resp"])


class TestRealFrames(unittest.TestCase):
    def test_reaction_wire_format_is_documented_emoji_object(self):
        r = resp("reaction_added_thumbs_up")
        self.assertIs(r["added"], True)
        self.assertEqual(r["reaction"]["chatReaction"]["reaction"], {"type": "emoji", "emoji": "👍"})

    def test_reaction_event(self):
        ev = mapping.normalize_reaction_event(resp("reaction_added_thumbs_up"), TARGETS)
        self.assertEqual(ev["emoji"], "👍")
        self.assertIs(ev["added"], True)
        self.assertEqual(ev["alias"], "alice")
        self.assertEqual(ev["chat_ref"], "@3")
        self.assertEqual(ev["direction"], "incoming")
        self.assertEqual(ev["item_id"], 24)

    def test_reaction_targets_a_message_we_sent(self):
        # The phone reacted to a message sent by the bot (chatDir directSnd on the item).
        ev = mapping.normalize_reaction_event(resp("reaction_added_check"), TARGETS)
        self.assertEqual(ev["emoji"], "✅")
        self.assertEqual(ev["item_id"], 23)

    def test_role_change(self):
        ev = mapping.normalize_group_member_event(resp("member_role"), TARGETS)
        self.assertEqual(ev["event"], "role_changed")
        self.assertEqual((ev["from_role"], ev["to_role"]), ("observer", "member"))
        self.assertEqual(ev["alias"], "famille")
        self.assertEqual(ev["by_member"], "Alice")

    def test_group_updated(self):
        ev = mapping.normalize_group_member_event(resp("group_updated"), TARGETS)
        self.assertEqual(ev["event"], "updated")
        self.assertEqual(ev["chat_ref"], "#1")
        self.assertEqual(ev["group_name"], "Famille")
        self.assertIn("previous_group_name", ev)

    def test_received_voice(self):
        item = resp("voice_received")["chatItems"][0]
        msg = mapping.normalize_chat_item(item, TARGETS)
        self.assertEqual(msg["file"]["kind"], "voice")
        self.assertEqual(msg["file"]["duration"], 6)
        self.assertEqual(msg["direction"], "incoming")
        self.assertEqual(msg["alias"], "alice")

    def test_group_system_item_is_not_a_message(self):
        item = resp("group_system_item")["chatItems"][0]
        self.assertIsNone(mapping.normalize_chat_item(item, TARGETS))

    def test_group_invitation_and_join_are_not_member_events(self):
        # Not mapped (yet): they must be ignored, not crash.
        for name in ("group_invitation", "user_joined_group"):
            self.assertIsNone(mapping.normalize_group_member_event(resp(name), TARGETS))


if __name__ == "__main__":
    unittest.main()
