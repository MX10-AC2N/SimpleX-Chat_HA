"""History items carry the reactions already on a message."""
import unittest

from custom_components.simplex.mapping import _reaction_counts


class TestReactionCounts(unittest.TestCase):
    def test_real_shape(self):
        raw = [
            {"reaction": {"type": "emoji", "emoji": "\U0001F44D"}, "userReacted": False, "totalReacted": 1},
            {"reaction": {"type": "emoji", "emoji": "\u2764"}, "userReacted": True, "totalReacted": 2},
        ]
        self.assertEqual(
            _reaction_counts(raw),
            [{"emoji": "\U0001F44D", "count": 1, "mine": False}, {"emoji": "\u2764", "count": 2, "mine": True}],
        )

    def test_garbage_is_ignored(self):
        self.assertEqual(_reaction_counts(None), [])
        self.assertEqual(_reaction_counts([1, {"reaction": 3}, {"reaction": {"emoji": "x"}, "totalReacted": 0}]), [])


if __name__ == "__main__":
    unittest.main()
