"""simplex/invitation websocket command (QR code in the dashboard)."""
import asyncio
import os
import sys
import types
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import ha_stubs  # noqa: E402

ha_stubs.install()

from custom_components.simplex import ws_api  # noqa: E402
from custom_components.simplex.const import DOMAIN  # noqa: E402
from custom_components.simplex.websocket_client import SimplexWsError  # noqa: E402


class _Conn:
    def __init__(self):
        self.result = self.error = None

    def send_result(self, _id, payload):
        self.result = payload

    def send_error(self, _id, code, message):
        self.error = (code, message)


class _Client:
    def __init__(self, fail=False):
        self.fail = fail

    async def create_invite(self):
        if self.fail:
            raise SimplexWsError("boom")
        return "https://simplex.chat/invitation#/?v=2&smp=abc"

    async def get_user_address(self):
        return "https://simplex.chat/contact#/?v=2&smp=xyz"


def _call(client, **extra):
    hass = types.SimpleNamespace(data={DOMAIN: {"e1": {"client": client, "targets": {}}}})
    conn = _Conn()
    msg = {"id": 1, "type": "simplex/invitation", "kind": "one_time", **extra}
    asyncio.new_event_loop().run_until_complete(ws_api.ws_invitation(hass, conn, msg))
    return conn


class TestInvitation(unittest.TestCase):
    def test_one_time_link(self):
        conn = _call(_Client())
        self.assertEqual(conn.result["kind"], "one_time")
        self.assertIn("invitation", conn.result["link"])

    def test_address_link(self):
        conn = _call(_Client(), kind="address")
        self.assertIn("contact", conn.result["link"])

    def test_cli_error_is_reported(self):
        conn = _call(_Client(fail=True))
        self.assertEqual(conn.error[0], "invite_failed")

    def test_command_requires_admin(self):
        self.assertTrue(getattr(ws_api.ws_invitation, "_ws_require_admin", False))


if __name__ == "__main__":
    unittest.main()
