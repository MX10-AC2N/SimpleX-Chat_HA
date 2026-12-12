"""Group management: the commands the services send, and how they pick their targets.

The command shapes below are the ones the bridge's ws-validate T17 ran against a
real SimpleX CLI 7.1.5 (/group, /_add, /_member role, /gp, /_leave, /_join,
/_remove). The `/_members` answer shape comes from the real binary (empty group).
"""

from __future__ import annotations

import asyncio
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import ha_stubs  # noqa: E402

ha_stubs.install()

from custom_components.simplex import _group_call  # noqa: E402
from custom_components.simplex.const import DOMAIN  # noqa: E402
from custom_components.simplex.websocket_client import (  # noqa: E402
    GROUP_ROLES,
    SimplexWsClient,
    SimplexWsError,
)

MEMBERS = [
    {"groupMemberId": 1, "localDisplayName": "SimpleX Bridge", "memberRole": "owner"},
    {"groupMemberId": 4, "localDisplayName": "phone1", "memberRole": "member",
     "memberProfile": {"displayName": "phone1"}},
    {"groupMemberId": 5, "localDisplayName": "phone3", "memberRole": "member"},
]


class _Scripted:
    def __init__(self, responses=None):
        self.cmds: list[str] = []
        self.responses = responses or {}
        self.client = SimplexWsClient("ws://test", asyncio.new_event_loop())

        async def fake_rpc(cmd, timeout=30.0):
            self.cmds.append(cmd)
            for prefix, resp in self.responses.items():
                if cmd.startswith(prefix):
                    return resp
            return {"type": "ok"}

        self.client._rpc_cmd = fake_rpc  # type: ignore[method-assign]


def run(coro):
    return asyncio.new_event_loop().run_until_complete(coro)


class TestCommands(unittest.TestCase):
    def test_create_group(self) -> None:
        s = _Scripted({"/group": {"type": "groupCreated",
                                  "groupInfo": {"groupId": 7, "localDisplayName": "famille"}}})
        self.assertEqual(run(s.client.create_group("famille")),
                         {"group_id": 7, "name": "famille"})
        self.assertEqual(s.cmds, ["/group famille"])

    def test_create_group_without_group_info_is_an_error(self) -> None:
        s = _Scripted({"/group": {"type": "chatCmdError"}})
        with self.assertRaises(SimplexWsError):
            run(s.client.create_group("famille"))

    def test_add_member(self) -> None:
        s = _Scripted()
        run(s.client.add_group_member(1, 3))
        run(s.client.add_group_member(1, 3, "admin"))
        self.assertEqual(s.cmds, ["/_add #1 3 member", "/_add #1 3 admin"])

    def test_role_remove_leave_join(self) -> None:
        s = _Scripted()
        run(s.client.set_group_member_role(1, 4, "admin"))
        run(s.client.remove_group_member(1, 5))
        run(s.client.leave_group(1))
        run(s.client.join_group(2))
        self.assertEqual(s.cmds, ["/_member role #1 4 admin", "/_remove #1 5",
                                  "/_leave #1", "/_join #2"])

    def test_list_members(self) -> None:
        s = _Scripted({"/_members": {"type": "groupMembers", "group": {"members": MEMBERS}}})
        self.assertEqual(run(s.client.list_group_members(1)), MEMBERS)
        self.assertEqual(s.cmds, ["/_members #1"])

    def test_list_members_of_an_empty_group(self) -> None:
        s = _Scripted({"/_members": {"type": "groupMembers", "group": {"groupInfo": {}, "members": []}}})
        self.assertEqual(run(s.client.list_group_members(1)), [])

    def test_rename_looks_the_current_name_up(self) -> None:
        s = _Scripted({"/_groups": {"type": "groupsList", "groups": [
            {"groupId": 1, "localDisplayName": "famille"}, {"groupId": 2, "localDisplayName": "amis"}]},
            "/_users": {}})
        s.client._get_user_id = _async_const(1)  # type: ignore[method-assign]
        run(s.client.rename_group(2, "copains"))
        self.assertEqual(s.cmds[-1], "/gp amis copains")

    def test_rename_unknown_group(self) -> None:
        s = _Scripted({"/_groups": {"type": "groupsList", "groups": []}})
        s.client._get_user_id = _async_const(1)  # type: ignore[method-assign]
        with self.assertRaises(SimplexWsError):
            run(s.client.rename_group(2, "copains"))
        self.assertFalse([c for c in s.cmds if c.startswith("/gp")])


def _async_const(value):
    async def f(*a, **k):
        return value
    return f


class TestResolveMember(unittest.TestCase):
    def setUp(self) -> None:
        self.s = _Scripted({"/_members": {"type": "groupMembers", "group": {"members": MEMBERS}}})

    def test_number_is_used_as_is_without_a_lookup(self) -> None:
        self.assertEqual(run(self.s.client.resolve_group_member_id(1, 4)), 4)
        self.assertEqual(run(self.s.client.resolve_group_member_id(1, "5")), 5)
        self.assertEqual(self.s.cmds, [])

    def test_name_is_looked_up(self) -> None:
        self.assertEqual(run(self.s.client.resolve_group_member_id(1, "phone3")), 5)
        self.assertEqual(run(self.s.client.resolve_group_member_id(1, "@phone1")), 4)

    def test_unknown_name(self) -> None:
        with self.assertRaises(SimplexWsError):
            run(self.s.client.resolve_group_member_id(1, "nobody"))

    def test_ambiguous_name(self) -> None:
        s = _Scripted({"/_members": {"type": "groupMembers", "group": {"members": MEMBERS + [
            {"groupMemberId": 9, "localDisplayName": "phone1"}]}}})
        with self.assertRaises(SimplexWsError):
            run(s.client.resolve_group_member_id(1, "phone1"))


class TestValidation(unittest.TestCase):
    def test_bad_input_never_reaches_the_cli(self) -> None:
        s = _Scripted()
        bad = [
            s.client.create_group("two words"), s.client.create_group(""),
            s.client.create_group("#x"), s.client.create_group("/x"),
            s.client.add_group_member(0, 3), s.client.add_group_member(1, True),
            s.client.add_group_member(1, 3, "root"), s.client.add_group_member(1, 3, "author"),
            s.client.set_group_member_role(1, 4, "boss"), s.client.remove_group_member(-1, 4),
            s.client.leave_group("1"), s.client.join_group(None),
        ]
        for coro in bad:
            with self.assertRaises(SimplexWsError):
                run(coro)
        self.assertEqual(s.cmds, [])

    def test_roles(self) -> None:
        self.assertEqual(GROUP_ROLES, ("observer", "member", "moderator", "admin", "owner"))


class _Hass:
    def __init__(self, targets):
        self.data = {DOMAIN: {"e1": {"client": "CLIENT", "targets": targets}}}


class _Call:
    def __init__(self, **data):
        self.data = data


class TestTargetResolution(unittest.TestCase):
    targets = {"famille": {"chat_ref": "#4"}, "alice": {"chat_ref": "@3"}}

    def test_group_id(self) -> None:
        self.assertEqual(_group_call(_Hass(self.targets), _Call(group_id=9)), ("CLIENT", 9))

    def test_group_alias(self) -> None:
        self.assertEqual(_group_call(_Hass(self.targets), _Call(alias="famille")), ("CLIENT", 4))

    def test_alias_of_a_contact_is_refused(self) -> None:
        with self.assertRaises(Exception):
            _group_call(_Hass(self.targets), _Call(alias="alice"))

    def test_both_or_neither_is_refused(self) -> None:
        for data in ({}, {"alias": "famille", "group_id": 4}):
            with self.assertRaises(Exception):
                _group_call(_Hass(self.targets), _Call(**data))


if __name__ == "__main__":
    unittest.main()


class TestMentions(unittest.TestCase):
    def setUp(self) -> None:
        self.s = _Scripted({"/_members": {"type": "groupMembers", "group": {"members": MEMBERS + [
            {"groupMemberId": 8, "localDisplayName": "Jean Paul"}]}}})

    def prepare(self, text, names):
        return run(self.s.client.prepare_mentions(1, text, names))

    def test_plain_name(self) -> None:
        self.assertEqual(self.prepare("@phone1 bonjour", ["phone1"]), ("@phone1 bonjour", {"phone1": 4}))

    def test_leading_at_in_the_list_is_accepted(self) -> None:
        self.assertEqual(self.prepare("@phone3 hi", ["@phone3"])[1], {"phone3": 5})

    def test_name_with_spaces_is_quoted(self) -> None:
        text, mentions = self.prepare("@Jean Paul bonjour", ["Jean Paul"])
        self.assertEqual((text, mentions), ("@'Jean Paul' bonjour", {"Jean Paul": 8}))

    def test_already_quoted_name_is_kept(self) -> None:
        self.assertEqual(self.prepare("@'Jean Paul' hi", ["Jean Paul"])[0], "@'Jean Paul' hi")

    def test_several(self) -> None:
        _, m = self.prepare("@phone1 et @phone3", ["phone1", "phone3"])
        self.assertEqual(m, {"phone1": 4, "phone3": 5})

    def test_errors(self) -> None:
        for text, names in (("@phone1 x", ["nobody"]), ("pas de mention", ["phone1"]),
                            ("@a x", ["it's"]), ("x", [""])):
            with self.assertRaises(SimplexWsError):
                self.prepare(text, names)

    def test_send_text_carries_the_mentions(self) -> None:
        run(self.s.client.send_text("#1", "@phone1 hi", mentions={"phone1": 4}))
        cmd = self.s.cmds[-1]
        self.assertTrue(cmd.startswith("/_send #1 json "))
        self.assertIn('"mentions":{"phone1":4}', cmd)

    def test_failed_send_with_mentions_never_falls_back_to_the_legacy_syntax(self) -> None:
        s = _Scripted()

        async def boom(cmd, timeout=30.0):
            s.cmds.append(cmd)
            raise SimplexWsError("invalidMention")

        s.client._rpc_cmd = boom  # type: ignore[method-assign]
        with self.assertRaises(SimplexWsError):
            run(s.client.send_text("#1", "@phone1 hi", mentions={"phone1": 4}))
        self.assertEqual(len(s.cmds), 1)


# Shape of a group item with mentions as the real CLI 7.1.5 returned it for the bot's own
# message (local run); the receiver's copy differs by chatDir and meta.userMention.
MENTION_ITEM = {
    "chatInfo": {"type": "group", "groupInfo": {"groupId": 1, "localDisplayName": "mgroup"}},
    "chatItem": {
        "chatDir": {"type": "groupRcv", "groupMember": {"groupMemberId": 6, "localDisplayName": "phone1"}},
        "meta": {"itemId": 12, "itemText": "@Tester salut", "userMention": True},
        "content": {"type": "rcvMsgContent", "msgContent": {"type": "text", "text": "@Tester salut"}},
        "mentions": {"Tester": {"memberId": "ANON", "memberRef": {
            "groupMemberId": 1, "displayName": "Tester", "localAlias": "", "memberRole": "owner"}}},
        "formattedText": [{"format": {"type": "mention", "memberName": "Tester"}, "text": "@Tester"},
                          {"text": " salut"}],
    },
}


class TestMentionEvents(unittest.TestCase):
    def test_incoming_item_exposes_mentions(self) -> None:
        from custom_components.simplex import mapping
        out = mapping.normalize_chat_item(MENTION_ITEM, {})
        self.assertEqual(out["mentions"], ["Tester"])
        self.assertIs(out["mentioned"], True)

    def test_item_without_mention(self) -> None:
        from custom_components.simplex import mapping
        item = {**MENTION_ITEM, "chatItem": {**MENTION_ITEM["chatItem"], "mentions": {},
                "meta": {"itemId": 13, "userMention": False}}}
        out = mapping.normalize_chat_item(item, {})
        self.assertEqual((out["mentions"], out["mentioned"]), ([], False))
