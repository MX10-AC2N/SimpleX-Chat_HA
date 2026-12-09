"""Tests for reactions, group membership events and voice messages.

The frames come from tests/data/documented_event_frames.json. They are
written from the official Bot API documentation, NOT captured from a CLI
(see the `_comment` in that file), so these tests pin down how the
integration reads the *documented* fields. Once simplex-bridge T15-T17 has
produced real CLI 7.1.5 captures, replay them here too.

Run with::

    python3 -m unittest discover -s tests -v
"""

from __future__ import annotations

import asyncio
import copy
import json
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import ha_stubs  # noqa: E402

ha_stubs.install()

from custom_components.simplex import (  # noqa: E402
    _client_and_chat_ref,
    _fire_group_member_event,
    _fire_reaction_event,
)
from custom_components.simplex.const import (  # noqa: E402
    DOMAIN,
    EVENT_GROUP_MEMBER_CHANGED,
    EVENT_REACTION_RECEIVED,
)
from custom_components.simplex.mapping import (  # noqa: E402
    GROUP_MEMBER_EVENTS,
    normalize_chat_item,
    normalize_group_member_event,
    normalize_reaction_event,
    reaction_emoji,
)
from custom_components.simplex.websocket_client import (  # noqa: E402
    SimplexWsClient,
    SimplexWsError,
)

from test_simplex import _FakeHass  # noqa: E402

with open(
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "documented_event_frames.json"),
    encoding="utf-8",
) as _fh:
    FRAMES = json.load(_fh)["frames"]

THUMBS_UP = "\U0001F44D"


def resp(name: str) -> dict:
    # A copy: tests are free to mutate a frame without leaking into the next one.
    return copy.deepcopy(FRAMES[name]["resp"])


TARGETS = {
    "ac2n": {"chat_ref": "@3", "name": "AC2N", "type": "contact"},
    "famille": {"chat_ref": "#7", "name": "Famille", "type": "group"},
}


class TestReactionMapping(unittest.TestCase):
    def test_added_reaction_in_a_direct_chat(self) -> None:
        ev = normalize_reaction_event(resp("reaction_added_direct"), TARGETS)
        self.assertEqual(ev["added"], True)
        self.assertEqual(ev["emoji"], THUMBS_UP)
        self.assertEqual(ev["item_id"], 16)
        self.assertEqual(ev["chat_ref"], "@3")
        self.assertEqual(ev["alias"], "ac2n")
        self.assertEqual(ev["type"], "contact")
        self.assertEqual(ev["direction"], "incoming")
        self.assertEqual(ev["sender"], "AC2N")
        self.assertEqual(ev["timestamp"], "2026-12-06T10:00:00Z")

    def test_removed_reaction(self) -> None:
        ev = normalize_reaction_event(resp("reaction_removed_direct"), TARGETS)
        self.assertEqual(ev["added"], False)
        self.assertEqual(ev["emoji"], THUMBS_UP)

    def test_own_reaction_is_marked_outgoing(self) -> None:
        ev = normalize_reaction_event(resp("reaction_own_echo"), TARGETS)
        self.assertEqual(ev["direction"], "outgoing")
        self.assertIsNone(ev["sender"])

    def test_reaction_in_a_group_names_the_member(self) -> None:
        ev = normalize_reaction_event(resp("reaction_in_group"), TARGETS)
        self.assertEqual(ev["chat_ref"], "#7")
        self.assertEqual(ev["type"], "group")
        self.assertEqual(ev["alias"], "famille")
        self.assertEqual(ev["sender"], "Maman")
        self.assertEqual(ev["item_id"], 40)

    def test_unknown_reaction_kind_keeps_the_raw_object(self) -> None:
        ev = normalize_reaction_event(resp("reaction_unknown_kind"), TARGETS)
        self.assertIsNone(ev["emoji"])
        self.assertEqual(ev["reaction"], {"type": "somethingNew", "value": 1})

    def test_reaction_object_can_be_sent_back_unchanged(self) -> None:
        ev = normalize_reaction_event(resp("reaction_added_direct"), TARGETS)
        self.assertEqual(ev["reaction"], {"type": "emoji", "emoji": THUMBS_UP})

    def test_missing_added_flag_is_rejected(self) -> None:
        self.assertIsNone(normalize_reaction_event(resp("reaction_missing_added"), TARGETS))

    def test_garbage_is_rejected_without_raising(self) -> None:
        for bad in (None, {}, {"type": "chatItemReaction"}, {"type": "newChatItems"}, "x", []):
            self.assertIsNone(normalize_reaction_event(bad, TARGETS), bad)  # type: ignore[arg-type]
        self.assertIsNone(
            normalize_reaction_event(
                {"type": "chatItemReaction", "added": True, "reaction": {"chatInfo": {}}}, TARGETS
            )
        )

    def test_unconfigured_chat_gets_a_name_fallback(self) -> None:
        ev = normalize_reaction_event(resp("reaction_added_direct"), {})
        self.assertEqual(ev["alias"], "ac2n")

    def test_reaction_emoji_helper(self) -> None:
        self.assertEqual(reaction_emoji({"type": "emoji", "emoji": THUMBS_UP}), THUMBS_UP)
        self.assertIsNone(reaction_emoji({"type": "emoji", "emoji": ""}))
        self.assertIsNone(reaction_emoji({"type": "x"}))
        self.assertIsNone(reaction_emoji(None))
        self.assertIsNone(reaction_emoji(THUMBS_UP))


class TestGroupMemberMapping(unittest.TestCase):
    def test_every_documented_event_is_covered(self) -> None:
        self.assertEqual(
            set(GROUP_MEMBER_EVENTS),
            {"joinedGroupMember", "joinedGroupMemberConnecting", "connectedToGroupMember",
         "memberRoleUser", "deletedMemberUser", "leftMember", "deletedMember", "memberRole",
         "groupUpdated"},
        )

    def test_member_joined(self) -> None:
        ev = normalize_group_member_event(resp("member_joined"), TARGETS)
        self.assertEqual(ev["event"], "joined")
        self.assertEqual(ev["chat_ref"], "#7")
        self.assertEqual(ev["alias"], "famille")
        self.assertEqual(ev["group_name"], "Famille")
        self.assertEqual(ev["member"], "Papa")
        self.assertEqual(ev["member_id"], 12)
        self.assertEqual(ev["member_role"], "member")
        self.assertIsNone(ev["by_member"])

    def test_member_left(self) -> None:
        ev = normalize_group_member_event(resp("member_left"), TARGETS)
        self.assertEqual(ev["event"], "left")
        self.assertEqual(ev["member"], "Papa")

    def test_member_removed_reads_the_deleted_member_key(self) -> None:
        ev = normalize_group_member_event(resp("member_removed"), TARGETS)
        self.assertEqual(ev["event"], "removed")
        self.assertEqual(ev["member"], "Intrus")
        self.assertEqual(ev["by_member"], "Maman")
        self.assertIs(ev["with_messages"], True)

    def test_role_change_gives_both_roles(self) -> None:
        ev = normalize_group_member_event(resp("member_role_changed"), TARGETS)
        self.assertEqual(ev["event"], "role_changed")
        self.assertEqual(ev["from_role"], "member")
        self.assertEqual(ev["to_role"], "admin")
        self.assertEqual(ev["by_member"], "Maman")
        self.assertEqual(ev["member"], "Papa")

    def test_only_the_relevant_keys_are_present(self) -> None:
        joined = normalize_group_member_event(resp("member_joined"), TARGETS)
        self.assertNotIn("from_role", joined)
        self.assertNotIn("with_messages", joined)

    def test_event_without_a_group_is_rejected(self) -> None:
        self.assertIsNone(normalize_group_member_event(resp("member_event_without_group"), TARGETS))

    def test_other_event_types_and_garbage_are_rejected(self) -> None:
        for bad in (None, {}, {"type": "groupUpdated"}, "x", []):
            self.assertIsNone(normalize_group_member_event(bad, TARGETS), bad)  # type: ignore[arg-type]


class TestVoiceMapping(unittest.TestCase):
    def _normalize(self, name: str) -> dict:
        item = resp(name)["chatItems"][0]
        return normalize_chat_item(item, TARGETS)

    def test_voice_exposes_its_duration(self) -> None:
        msg = self._normalize("voice_incoming")
        self.assertEqual(msg["file"]["kind"], "voice")
        self.assertEqual(msg["file"]["duration"], 7)
        self.assertEqual(msg["file"]["name"], "voice_1.m4a")

    def test_voice_without_a_duration_still_maps(self) -> None:
        msg = self._normalize("voice_without_duration")
        self.assertEqual(msg["file"]["kind"], "voice")
        self.assertNotIn("duration", msg["file"])

    def test_non_voice_files_have_no_duration(self) -> None:
        item = {
            "chatInfo": {"type": "direct", "contact": {"contactId": 3, "localDisplayName": "AC2N"}},
            "chatItem": {
                "itemId": 60,
                "meta": {
                    "chatDir": {"type": "directRcv"},
                    "itemText": "doc.pdf",
                    "itemFile": {"fileId": 1, "fileName": "doc.pdf", "fileSize": 10},
                },
                "content": {
                    "type": "rcvMsgContent",
                    "msgContent": {"type": "file", "text": "", "duration": 5},
                },
            },
        }
        self.assertNotIn("duration", normalize_chat_item(item, TARGETS)["file"])

    def test_boolean_duration_is_ignored(self) -> None:
        item = resp("voice_incoming")["chatItems"][0]
        item["chatItem"]["content"]["msgContent"]["duration"] = True
        self.assertNotIn("duration", normalize_chat_item(item, TARGETS)["file"])


class _Scripted:
    """A client whose RPC layer records the commands instead of sending them."""

    def __init__(self) -> None:
        self.cmds: list[str] = []
        self.client = SimplexWsClient("ws://test", asyncio.new_event_loop())

        async def fake_rpc(cmd, timeout=30.0):
            self.cmds.append(cmd)
            return {"type": "ok"}

        self.client._rpc_cmd = fake_rpc  # type: ignore[method-assign]


class TestSendReaction(unittest.TestCase):
    def run_(self, coro):
        return asyncio.new_event_loop().run_until_complete(coro)

    def test_add_with_an_emoji(self) -> None:
        s = _Scripted()
        self.run_(s.client.send_reaction("@3", 16, THUMBS_UP))
        cmd = s.cmds[0]
        self.assertTrue(cmd.startswith("/_reaction @3 16 on "), cmd)
        self.assertEqual(
            json.loads(cmd.split(" on ", 1)[1]), {"type": "emoji", "emoji": THUMBS_UP}
        )

    def test_remove(self) -> None:
        s = _Scripted()
        self.run_(s.client.send_reaction("#7", 40, THUMBS_UP, add=False))
        self.assertTrue(s.cmds[0].startswith("/_reaction #7 40 off "), s.cmds[0])

    def test_a_received_reaction_object_is_sent_back_verbatim(self) -> None:
        s = _Scripted()
        original = {"type": "somethingNew", "value": 1}
        self.run_(s.client.send_reaction("@3", 16, original))
        self.assertEqual(json.loads(s.cmds[0].split(" on ", 1)[1]), original)

    def test_invalid_input_never_reaches_the_cli(self) -> None:
        s = _Scripted()
        for item_id, reaction in ((0, THUMBS_UP), (-1, THUMBS_UP), (True, THUMBS_UP),
                                  ("16", THUMBS_UP), (16, ""), (16, {}), (16, 5)):
            with self.assertRaises(SimplexWsError, msg=(item_id, reaction)):
                self.run_(s.client.send_reaction("@3", item_id, reaction))  # type: ignore[arg-type]
        self.assertEqual(s.cmds, [])


class TestSendVoice(unittest.TestCase):
    def run_(self, coro):
        return asyncio.new_event_loop().run_until_complete(coro)

    def test_command_shape(self) -> None:
        s = _Scripted()
        self.run_(s.client.send_voice("@3", "/config/simplex_outbox/a.m4a", 12))
        prefix = "/_send @3 json "
        self.assertTrue(s.cmds[0].startswith(prefix), s.cmds[0])
        composed = json.loads(s.cmds[0][len(prefix):])
        self.assertEqual(
            composed,
            [
                {
                    "fileSource": {"filePath": "/config/simplex_outbox/a.m4a"},
                    "msgContent": {"type": "voice", "text": "", "duration": 12},
                    "mentions": {},
                }
            ],
        )

    def test_works_for_a_group(self) -> None:
        s = _Scripted()
        self.run_(s.client.send_voice("#7", "/x.m4a", 3))
        self.assertTrue(s.cmds[0].startswith("/_send #7 json "))

    def test_bad_durations_never_reach_the_cli(self) -> None:
        s = _Scripted()
        for duration in (0, -4, True, 2.5, "7", None):
            with self.assertRaises(SimplexWsError, msg=duration):
                self.run_(s.client.send_voice("@3", "/x.m4a", duration))  # type: ignore[arg-type]
        self.assertEqual(s.cmds, [])

    def test_a_failed_send_is_not_downgraded_to_a_plain_file(self) -> None:
        s = _Scripted()

        async def failing(cmd, timeout=30.0):
            s.cmds.append(cmd)
            raise SimplexWsError("boom")

        s.client._rpc_cmd = failing  # type: ignore[method-assign]
        with self.assertRaises(SimplexWsError):
            self.run_(s.client.send_voice("@3", "/x.m4a", 3))
        self.assertEqual(len(s.cmds), 1)
        self.assertFalse(any(c.startswith("/f ") for c in s.cmds))


class TestEventFiring(unittest.TestCase):
    def test_reaction_event_is_fired_with_the_raw_frame(self) -> None:
        hass = _FakeHass()
        out = _fire_reaction_event(hass, "entry-1", resp("reaction_added_direct"), TARGETS)  # type: ignore[arg-type]
        self.assertIsNotNone(out)
        (etype, data), = hass.bus.events
        self.assertEqual(etype, EVENT_REACTION_RECEIVED)
        self.assertEqual(etype, "simplex_reaction_received")
        self.assertEqual(data["entry_id"], "entry-1")
        self.assertEqual(data["emoji"], THUMBS_UP)
        self.assertEqual(data["raw"], resp("reaction_added_direct"))

    def test_unusable_reaction_fires_nothing(self) -> None:
        hass = _FakeHass()
        self.assertIsNone(
            _fire_reaction_event(hass, "e", resp("reaction_missing_added"), TARGETS)  # type: ignore[arg-type]
        )
        self.assertEqual(hass.bus.events, [])

    def test_group_member_event_is_fired(self) -> None:
        hass = _FakeHass()
        _fire_group_member_event(hass, "entry-1", resp("member_role_changed"), TARGETS)  # type: ignore[arg-type]
        (etype, data), = hass.bus.events
        self.assertEqual(etype, EVENT_GROUP_MEMBER_CHANGED)
        self.assertEqual(etype, "simplex_group_member_changed")
        self.assertEqual(data["event"], "role_changed")
        self.assertEqual(data["to_role"], "admin")
        self.assertEqual(data["raw"]["type"], "memberRole")

    def test_unusable_group_event_fires_nothing(self) -> None:
        hass = _FakeHass()
        self.assertIsNone(
            _fire_group_member_event(hass, "e", resp("member_event_without_group"), TARGETS)  # type: ignore[arg-type]
        )
        self.assertEqual(hass.bus.events, [])


class _Call:
    def __init__(self, **data) -> None:
        self.data = data


class TestServiceTargetResolution(unittest.TestCase):
    def setUp(self) -> None:
        self.client = object()
        self.hass = _FakeHass()
        self.hass.data[DOMAIN] = {"entry-1": {"client": self.client, "targets": TARGETS}}

    def test_alias_resolves_to_its_chat_ref(self) -> None:
        client, ref = _client_and_chat_ref(self.hass, _Call(alias="famille"))  # type: ignore[arg-type]
        self.assertIs(client, self.client)
        self.assertEqual(ref, "#7")

    def test_raw_chat_ref_wins_without_an_alias(self) -> None:
        _, ref = _client_and_chat_ref(self.hass, _Call(chat_ref="@9"))  # type: ignore[arg-type]
        self.assertEqual(ref, "@9")

    def test_neither_alias_nor_chat_ref_is_an_error(self) -> None:
        with self.assertRaises(Exception) as ctx:
            _client_and_chat_ref(self.hass, _Call())  # type: ignore[arg-type]
        self.assertIn("alias", str(ctx.exception))

    def test_unknown_alias_is_an_error(self) -> None:
        with self.assertRaises(Exception):
            _client_and_chat_ref(self.hass, _Call(alias="nobody"))  # type: ignore[arg-type]


if __name__ == "__main__":
    unittest.main()
