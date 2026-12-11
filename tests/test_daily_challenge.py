import datetime as dt
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import generate_daily_challenge as daily

class DailyChallengeTests(unittest.TestCase):
    def test_365_days_are_unique_and_beatable(self):
        seen = set()
        start = dt.date(2026, 1, 1)
        for offset in range(365):
            level = daily.build(start + dt.timedelta(days=offset), 0)
            ok, reason = daily.validate(level)
            self.assertTrue(ok, f"{level['id']}: {reason}")
            signature = daily.fingerprint(level)
            self.assertNotIn(signature, seen, f"Repeated layout: {level['id']}")
            seen.add(signature)
            for world in (level['p1'], level['p2']):
                self.assertEqual(len(world['portals']), 1)
                self.assertIsInstance(world['bouncePads'], list)
                self.assertGreaterEqual(len(world['movingHazards']) + len(world['laserGates']) + len(world['spikes']) + len(world['bouncePads']), 3)

if __name__ == '__main__':
    unittest.main()
