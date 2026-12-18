"""HTTPS voice recorder: tokens and self-signed certificate."""
import os
import sys
import tempfile
import time
import unittest
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import ha_stubs  # noqa: E402

ha_stubs.install()

from custom_components.simplex.recorder import MAX_TOKENS, RecorderTokens, ensure_certificate  # noqa: E402


class TestTokens(unittest.TestCase):
    def test_valid_then_expired(self):
        t = RecorderTokens()
        tok = t.create("julien", "e1", "Julien", ttl=60)
        self.assertEqual(t.get(tok)["alias"], "julien")
        expired = t.create("a", "e1", "A", ttl=-1)
        self.assertIsNone(t.get(expired))

    def test_unknown_and_empty_tokens(self):
        t = RecorderTokens()
        self.assertIsNone(t.get("nope"))
        self.assertIsNone(t.get(""))

    def test_tokens_are_random_and_capped(self):
        t = RecorderTokens()
        toks = {t.create("a", "e", "A") for _ in range(MAX_TOKENS + 5)}
        self.assertEqual(len(toks), MAX_TOKENS + 5)
        self.assertLessEqual(len(t._tokens), MAX_TOKENS)


class TestCertificate(unittest.TestCase):
    def test_certificate_is_created_once_with_private_key(self):
        try:
            import cryptography  # noqa: F401
        except ImportError:
            self.skipTest("cryptography not installed")
        with tempfile.TemporaryDirectory() as d:
            cert, key = ensure_certificate(Path(d) / "sub")
            self.assertTrue(cert.is_file() and key.is_file())
            self.assertEqual(oct(key.stat().st_mode & 0o777), "0o600")
            first = cert.read_bytes()
            ensure_certificate(Path(d) / "sub")
            self.assertEqual(cert.read_bytes(), first)  # not regenerated


if __name__ == "__main__":
    unittest.main()
