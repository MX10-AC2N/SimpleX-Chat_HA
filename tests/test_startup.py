"""Regression tests for bugs that only show up when Home Assistant starts the entry."""
import os
import sys
import types
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import ha_stubs  # noqa: E402

ha_stubs.install()

from homeassistant.const import EntityCategory  # noqa: E402

from custom_components.simplex import __init__ as integration  # noqa: E402,F401
import custom_components.simplex as simplex  # noqa: E402
from custom_components.simplex import binary_sensor, sensor  # noqa: E402
from custom_components.simplex.const import SERVICE_INSTALL_DASHBOARD  # noqa: E402


class TestStartup(unittest.TestCase):
    def test_every_service_is_registered_without_name_errors(self):
        """`_register_services` once raised NameError (undefined constant) and
        aborted the whole config entry."""
        registered = []
        hass = types.SimpleNamespace(
            data={},
            services=types.SimpleNamespace(
                async_register=lambda domain, name, *a, **k: registered.append(name),
                has_service=lambda *a: False,
                async_remove=lambda *a: None,
            ),
        )
        simplex._register_services(hass)
        self.assertIn(SERVICE_INSTALL_DASHBOARD, registered)
        self.assertGreaterEqual(len(registered), 15)

    def test_entity_category_is_the_enum_not_a_string(self):
        """HA rejects the plain string "diagnostic" and drops the entities."""
        for module in (sensor, binary_sensor):
            for obj in vars(module).values():
                cat = getattr(obj, "_attr_entity_category", None)
                if isinstance(obj, type) and cat is not None:
                    self.assertIsInstance(cat, EntityCategory, f"{module.__name__}.{obj.__name__}")


if __name__ == "__main__":
    unittest.main()
