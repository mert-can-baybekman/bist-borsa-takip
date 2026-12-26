import unittest
from datetime import datetime, timezone

from scripts.update_tuik_cpi import extract_metric, merge_history, should_skip_refresh


class TuikCpiTests(unittest.TestCase):
    def test_extract_metric_reads_monthly_values_and_stops_at_next_section(self):
        rows = [
            ["Title"],
            ["Endeks - Index"],
            ["Year", "January", "February", "March"],
            [2025.0, 100.0, 101.5, ""],
            ["Monthly rate of change (%)"],
            [2025.0, 1.0, 1.5, 0.0],
        ]

        self.assertEqual(
            extract_metric(rows, "Endeks - Index"),
            {"2025-01-01": 100.0, "2025-02-01": 101.5},
        )

    def test_merge_history_deduplicates_and_applies_authoritative_values(self):
        merged = merge_history(
            [{"date": "2025-01-01", "index": 100.0}, {"date": "2025-02-01", "index": 101.0}],
            [{"date": "2025-02-01", "index": 101.5}, {"date": "2025-03-01", "index": 103.0}],
        )

        self.assertEqual(
            merged,
            [
                {"date": "2025-01-01", "index": 100.0},
                {"date": "2025-02-01", "index": 101.5},
                {"date": "2025-03-01", "index": 103.0},
            ],
        )

    def test_skip_refresh_only_when_latest_observation_is_current_or_previous_month(self):
        history = [{"date": "2026-11-01", "index": 142.33}]

        self.assertTrue(should_skip_refresh(history, datetime(2026, 12, 26, tzinfo=timezone.utc)))
        self.assertFalse(should_skip_refresh(history, datetime(2027, 1, 3, tzinfo=timezone.utc)))


if __name__ == "__main__":
    unittest.main()
