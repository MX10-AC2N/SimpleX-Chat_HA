"""The options menu must be fully translated, and fr/en must have the same keys."""
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "custom_components" / "simplex"
FILES = ("strings.json", "translations/en.json", "translations/fr.json")


def keys(node, prefix=""):
    out = set()
    for k, v in node.items():
        out.add(prefix + k)
        if isinstance(v, dict):
            out |= keys(v, prefix + k + ".")
    return out


class TestOptionsStrings(unittest.TestCase):
    def test_same_keys_everywhere(self):
        sets = [keys(json.loads((ROOT / f).read_text("utf-8"))) for f in FILES]
        self.assertEqual(sets[0], sets[1])
        self.assertEqual(sets[1], sets[2])

    def test_every_menu_entry_and_step_has_a_label(self):
        full = (ROOT / "config_flow.py").read_text("utf-8")
        src = full[full.index("class OptionsFlowHandler"):]
        menus = {}
        for step, opts in re.findall(r'step_id="(\w+)",\s*menu_options=\[([^\]]*)\]', src):
            menus[step] = re.findall(r'"(\w+)"', opts)
        for opts in re.findall(r"menu_options=\[([^\]]*)\]", src):
            menus.setdefault("init", re.findall(r'"(\w+)"', opts))
        self.assertIn("contacts", menus)
        self.assertIn("groups", menus)
        self.assertEqual(set(menus["init"]), {"contacts", "groups", "notifications", "install_dashboard", "settings"})
        steps = set(re.findall(r'step_id="(\w+)"', src))
        for f in FILES:
            opt = json.loads((ROOT / f).read_text("utf-8"))["options"]["step"]
            for step, entries in menus.items():
                for e in entries:
                    self.assertIn(e, opt[step]["menu_options"], f"{f}: menu {step} lacks {e}")
                    self.assertTrue(opt[step]["menu_options"][e].strip())
            for step in steps:
                self.assertIn(step, opt, f"{f}: step {step} has no strings")
                self.assertTrue(opt[step]["title"].strip())
            # Short enough to stay readable on a phone.
            for e, label in opt["init"]["menu_options"].items():
                self.assertLessEqual(len(label), 28, f"{f}: {e} label too long")


if __name__ == "__main__":
    unittest.main()
