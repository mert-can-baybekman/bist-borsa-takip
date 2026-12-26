#!/usr/bin/env python3
"""Refresh the local CPI series from the public TUIK data-portal workbook."""

import json
import math
import random
import time
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

import xlrd


DOWNLOAD_URL = (
    "https://veriportali.tuik.gov.tr/api/en/data/downloads"
    "?t=i&p=FBj25K6lxl58cKKM%2Fu3USeREngeZCXgjbozJOYDSdm5ApVa%2BdHbw2HpCoIJ"
    "%2FaZvme0oHo7DIR5ycnrEdM9fxYbiy2Oh4JLZodIcErp5nHHxBdXoUYDBnAsXSgUwdxiSd"
)
OUTPUT_PATH = Path(__file__).resolve().parents[1] / "data" / "tuik-cpi.json"
MONTH_COUNT = 12
MAX_ATTEMPTS = 5


def _retry_delay(attempt, retry_after):
    if retry_after:
        try:
            return max(0, float(retry_after))
        except ValueError:
            try:
                retry_time = parsedate_to_datetime(retry_after)
                return max(0, (retry_time - datetime.now(timezone.utc)).total_seconds())
            except (TypeError, ValueError, OverflowError):
                pass
    return min(60, 2 ** attempt + random.uniform(0.5, 1.5))


def download_workbook():
    request = Request(
        DOWNLOAD_URL,
        headers={
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/131.0.0.0 Safari/537.36"
            ),
            "Accept": "application/vnd.ms-excel,application/octet-stream,*/*",
            "Referer": "https://veriportali.tuik.gov.tr/",
        },
    )
    for attempt in range(MAX_ATTEMPTS):
        try:
            with urlopen(request, timeout=30) as response:
                if response.status != 200:
                    raise RuntimeError(f"TUIK workbook returned HTTP {response.status}")
                return response.read()
        except HTTPError as error:
            if error.code not in (429, 500, 502, 503, 504) or attempt == MAX_ATTEMPTS - 1:
                raise
            delay = _retry_delay(attempt, error.headers.get("Retry-After"))
            print(f"TUIK returned HTTP {error.code}; retrying in {delay:.1f}s.")
            time.sleep(delay)
        except URLError:
            if attempt == MAX_ATTEMPTS - 1:
                raise
            delay = _retry_delay(attempt, None)
            print(f"TUIK connection failed; retrying in {delay:.1f}s.")
            time.sleep(delay)
    raise RuntimeError("TUIK workbook could not be downloaded after retries.")


def _numeric(value):
    return isinstance(value, (int, float)) and math.isfinite(value)


def extract_metric(rows, section_marker):
    marker = section_marker.casefold()
    section_index = next(
        (
            index
            for index, row in enumerate(rows)
            if any(marker in str(value).casefold() for value in row)
        ),
        None,
    )
    if section_index is None:
        return {}

    observations = {}
    for row in rows[section_index + 1 :]:
        if not row or not _numeric(row[0]):
            if observations:
                break
            continue
        year = int(row[0])
        if year < 1900 or year > 2200:
            if observations:
                break
            continue
        for month, value in enumerate(row[1 : MONTH_COUNT + 1], start=1):
            if _numeric(value):
                observations[f"{year:04d}-{month:02d}-01"] = float(value)
    return observations


def parse_workbook(workbook_bytes):
    workbook = xlrd.open_workbook(file_contents=workbook_bytes, on_demand=True)
    try:
        if not workbook.sheet_names():
            raise ValueError("TUIK workbook has no worksheets.")
        sheet = workbook.sheet_by_index(0)
        rows = [sheet.row_values(index) for index in range(sheet.nrows)]
    finally:
        workbook.release_resources()

    if not any("[2025=100]" in str(value) for row in rows[:8] for value in row):
        raise ValueError("TUIK workbook is not the expected 2025=100 CPI series.")

    indices = extract_metric(rows, "Endeks - Index")
    if len(indices) < 12:
        raise ValueError("TUIK workbook does not contain a complete CPI index series.")
    monthly_rates = extract_metric(rows, "Monthly rate of change (%)")
    annual_rates = extract_metric(rows, "Annual rate of change (%)")
    annual_averages = extract_metric(rows, "Rate of change in 12 month averages (%)")

    history = []
    for date, index in sorted(indices.items()):
        record = {"date": date, "index": round(index, 6)}
        if date in monthly_rates:
            record["monthlyRate"] = monthly_rates[date]
        if date in annual_rates:
            record["annualRate"] = annual_rates[date]
        if date in annual_averages:
            record["annualAverageRate"] = annual_averages[date]
        history.append(record)
    return history


def merge_history(existing, incoming):
    by_date = {
        record["date"]: record
        for record in existing
        if isinstance(record, dict) and isinstance(record.get("date"), str)
    }
    by_date.update({record["date"]: record for record in incoming})
    return [by_date[date] for date in sorted(by_date)]


def should_skip_refresh(history, now=None):
    if not history:
        return False
    latest = datetime.strptime(history[-1]["date"], "%Y-%m-%d")
    current = now or datetime.now(timezone.utc)
    months_behind = (current.year - latest.year) * 12 + current.month - latest.month
    return 0 <= months_behind <= 1


def update_dataset(output_path=OUTPUT_PATH):
    existing_payload = {}
    if output_path.exists():
        existing_payload = json.loads(output_path.read_text(encoding="utf-8"))
        if not isinstance(existing_payload, dict) or not isinstance(existing_payload.get("history"), list):
            raise ValueError(f"{output_path} does not contain a valid CPI history.")

    existing_history = existing_payload.get("history", [])
    if should_skip_refresh(existing_history):
        print(f"CPI is current through {existing_history[-1]['date']}; no download needed.")
        return False

    incoming = parse_workbook(download_workbook())
    history = merge_history(existing_history, incoming)
    if not history:
        raise ValueError("TUIK workbook produced an empty CPI history.")

    payload = {
        "source": "TÜİK",
        "series": "TÜFE (2025=100)",
        "updatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"),
        "history": history,
    }
    unchanged = (
        existing_payload.get("history") == history
        and existing_payload.get("source") == payload["source"]
        and existing_payload.get("series") == payload["series"]
    )
    if unchanged:
        print(f"No CPI observations changed; latest month is {history[-1]['date']}.")
        return False

    output_path.parent.mkdir(parents=True, exist_ok=True)
    temporary_path = output_path.with_suffix(output_path.suffix + ".tmp")
    temporary_path.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    temporary_path.replace(output_path)
    print(f"Saved {len(history)} CPI observations through {history[-1]['date']} to {output_path}.")
    return True


if __name__ == "__main__":
    update_dataset()
