"""Scheduled summaries."""
import asyncio
import os
import sys
import types
import unittest
from datetime import datetime

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import ha_stubs  # noqa: E402

ha_stubs.install()

from custom_components.simplex import rules as r  # noqa: E402
from custom_components.simplex import summaries as sm  # noqa: E402
from custom_components.simplex.const import DOMAIN  # noqa: E402


def base(**kw):
    d = {"name": "Matin", "time": "8:00", "entities": ["sensor.temp"], "targets": ["@1"]}
    d.update(kw)
    return d


class TestPure(unittest.TestCase):
    def test_clean(self):
        s = sm.clean_summary(base(days=[0, 4, "x", 9]))
        self.assertEqual((s["time"], s["days"]), ("08:00", [0, 4]))
        for bad in (base(time="25:00"), base(targets=[]), base(entities=[], header="")):
            with self.assertRaises(ValueError):
                sm.clean_summary(bad)

    def test_due(self):
        s = sm.clean_summary(base(days=[0]))  # Monday
        mon = lambda h, m: datetime(2026, 12, 28, h, m)
        self.assertTrue(sm.is_due(s, mon(8, 0)))
        self.assertTrue(sm.is_due(s, mon(8, 29)))
        self.assertFalse(sm.is_due(s, mon(7, 59)))
        self.assertFalse(sm.is_due(s, mon(8, 30)))  # too late (restart at noon)
        self.assertFalse(sm.is_due(s, datetime(2026, 12, 29, 8, 0)))  # Tuesday
        self.assertFalse(sm.is_due({**s, "last": "2026-12-28"}, mon(8, 5)))

    def test_text(self):
        st = lambda state, **a: types.SimpleNamespace(state=state, attributes=a)
        states = {"sensor.temp": st("-3.5", friendly_name="Extérieur", unit_of_measurement="°C"), "sensor.off": st("unavailable")}
        s = sm.clean_summary(base(entities=["sensor.temp", "sensor.off", "sensor.gone"], header="Bonjour"))
        text = sm.build_text(s, states)
        self.assertIn("*Bonjour*", text)
        self.assertIn("• Extérieur : -3.5 °C", text)
        self.assertIn("sensor.off : —", text)
        self.assertIn("introuvable", text)


class TestEngine(unittest.TestCase):
    def test_tick_sends_once_a_day(self):
        from homeassistant.helpers.storage import Store

        Store._mem.clear()
        sent, ticks = [], []

        class Client:
            connected = True

            async def send_text(self, ref, text, **kw):
                sent.append((ref, text))

        pn = types.ModuleType("homeassistant.components.persistent_notification")
        pn.async_register_callback = lambda hass, cb: (lambda: None)
        sys.modules.setdefault("homeassistant.components", types.ModuleType("homeassistant.components")).persistent_notification = pn
        sys.modules["homeassistant.components.persistent_notification"] = pn
        evmod = sys.modules["homeassistant.helpers.event"]
        saved = evmod.async_track_time_interval
        evmod.async_track_time_interval = lambda h, a, i: ticks.append(a) or (lambda: None)
        saved_now, r._now = r._now, lambda: datetime(2026, 12, 28, 8, 2)
        tasks = []
        hass = types.SimpleNamespace(
            data={DOMAIN: {"e": {"client": Client(), "registry": None}}},
            states={"sensor.temp": types.SimpleNamespace(state="4", attributes={"friendly_name": "Salon"})},
            async_create_task=lambda c: tasks.append(c),
            bus=types.SimpleNamespace(async_listen=lambda n, cb: (lambda: None)),
        )
        entry = types.SimpleNamespace(options={}, entry_id="e")

        async def go():
            await r.async_setup_rules(hass, entry)
            store = await r.async_get_rules(hass)
            await store.async_upsert_summary("e", base())
            await ticks[0]()
            await ticks[0]()  # same day: nothing more
            runner = hass.data[r.SUMMARY_RUNNERS]["e"]
            return await runner(store.summaries("e")[0]["id"])

        try:
            outcome = asyncio.run(go())
        finally:
            evmod.async_track_time_interval = saved
            r._now = saved_now
        self.assertEqual(outcome, "sent")
        self.assertEqual(len(sent), 2)  # scheduled once + manual run
        self.assertIn("Salon : 4", sent[0][1])


if __name__ == "__main__":
    unittest.main()
