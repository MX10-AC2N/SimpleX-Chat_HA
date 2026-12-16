"""File retention: age and size limits on the shared media folders."""
import os
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import ha_stubs  # noqa: E402

ha_stubs.install()

from custom_components.simplex.storage import prune_directory  # noqa: E402


def _make(d, name, size, age_days):
    p = os.path.join(d, name)
    with open(p, "wb") as fh:
        fh.write(b"x" * size)
    t = time.time() - age_days * 86400
    os.utime(p, (t, t))
    return p


class TestPrune(unittest.TestCase):
    def test_age_limit(self):
        with tempfile.TemporaryDirectory() as d:
            old = _make(d, "old.jpg", 10, 40)
            new = _make(d, "new.jpg", 10, 1)
            deleted, freed = prune_directory(d, 30, 0)
            self.assertEqual((deleted, freed), (1, 10))
            self.assertFalse(os.path.exists(old))
            self.assertTrue(os.path.exists(new))

    def test_size_limit_removes_oldest_first(self):
        with tempfile.TemporaryDirectory() as d:
            a = _make(d, "a.bin", 600_000, 3)
            b = _make(d, "b.bin", 600_000, 2)
            c = _make(d, "c.bin", 600_000, 1)
            deleted, _ = prune_directory(d, 0, 1)  # 1 MB cap
            self.assertEqual(deleted, 2)
            self.assertFalse(os.path.exists(a))
            self.assertFalse(os.path.exists(b))
            self.assertTrue(os.path.exists(c))

    def test_disabled_and_missing_dir_do_nothing(self):
        with tempfile.TemporaryDirectory() as d:
            f = _make(d, "x.jpg", 10, 400)
            self.assertEqual(prune_directory(d, 0, 0), (0, 0))
            self.assertTrue(os.path.exists(f))
        self.assertEqual(prune_directory("/nonexistent-dir", 30, 10), (0, 0))

    def test_hidden_files_and_subfolders_are_kept(self):
        with tempfile.TemporaryDirectory() as d:
            hidden = _make(d, ".keep", 10, 400)
            os.mkdir(os.path.join(d, "sub"))
            self.assertEqual(prune_directory(d, 1, 0), (0, 0))
            self.assertTrue(os.path.exists(hidden))


if __name__ == "__main__":
    unittest.main()
