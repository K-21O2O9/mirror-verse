import datetime as dt
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import generate_daily_challenge as daily

class DailyChallengeTests(unittest.TestCase):
    def test_year_of_levels_are_unique_and_beatable(self):
        seen = set()
        start = dt.date(2026, 1, 1)
        for offset in range(365):
            level = daily.build(start + dt.timedelta(days=offset), 0)
            ok, reason = daily.simulate(level)
            self.assertTrue(ok, f"{level['id']}: {reason}")
            signature = daily.fingerprint(level)
            self.assertNotIn(signature, seen, f"Repeated geometry: {level['id']}")
            seen.add(signature)
            for world in (level["p1"], level["p2"]):
                self.assertEqual(len(world["gaps"]), 3)
                self.assertGreaterEqual(len(world["spikes"]) + len(world["movingHazards"]) + len(world["laserGates"]), 2)
                self.assertGreaterEqual(len(world["platforms"]), 4)

    def test_daily_level_contains_distinct_world_hazards(self):
        level = daily.build(dt.date(2026, 12, 13), 7)
        self.assertNotEqual(
            (len(level["p1"]["spikes"]), len(level["p1"]["movingHazards"]), len(level["p1"]["laserGates"])),
            (len(level["p2"]["spikes"]), len(level["p2"]["movingHazards"]), len(level["p2"]["laserGates"]))
        )

if __name__ == "__main__":
    unittest.main()
