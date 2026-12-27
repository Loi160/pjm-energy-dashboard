"""Aggregate PJM Hourly Energy Consumption CSVs (PJME, AEP, DOM) into compact web-ready JSON/JS."""

from collections import defaultdict
import csv
from datetime import datetime
import json
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
WORKSPACE_DIR = ROOT_DIR.parent
OUT_DIR = ROOT_DIR / "data"

REGIONS = {
    "PJME": {
        "name": "PJM East (PJME)",
        "description": "Wilayah Timur PJM Interconnection (Pennsylvania, New Jersey, Maryland, Delaware)",
        "file": WORKSPACE_DIR / "PJME_hourly.csv",
    },
    "AEP": {
        "name": "American Electric Power (AEP)",
        "description": "Wilayah Layanan American Electric Power (Ohio, Indiana, Michigan, Virginia Barat)",
        "file": WORKSPACE_DIR / "AEP_hourly.csv",
    },
    "DOM": {
        "name": "Dominion Virginia Power (DOM)",
        "description": "Wilayah Layanan Dominion Energy (Virginia & Carolina Utara)",
        "file": WORKSPACE_DIR / "DOM_hourly.csv",
    },
}

TIME_BUCKETS = [
    ("Dini Hari (00–05)", range(0, 6)),
    ("Pagi (06–11)", range(6, 12)),
    ("Siang–Sore (12–17)", range(12, 18)),
    ("Malam (18–23)", range(18, 24)),
]


def get_bucket(hour: int) -> str:
    for label, hrs in TIME_BUCKETS:
        if hour in hrs:
            return label
    return TIME_BUCKETS[0][0]


def aggregate_region(path: Path) -> dict:
    total_mw = 0.0
    count = 0
    min_mw = float("inf")
    max_mw = float("-inf")
    min_dt = ""
    max_dt = ""

    # Overlapping window 2006-01-01 to 2017-12-31 (12 complete calendar years for fair comparison)
    overlap_total_mw = 0.0
    overlap_count = 0

    by_year = defaultdict(lambda: [0.0, 0, float("-inf")])  # sum, n, max
    by_month_avg = defaultdict(lambda: [0.0, 0])  # month 1..12 -> sum, n
    by_year_month = defaultdict(lambda: [0.0, 0])  # YYYY-MM -> sum, n
    by_weekday = defaultdict(lambda: [0.0, 0])  # 0..6 (Mon..Sun) -> sum, n
    by_hour = defaultdict(lambda: [0.0, 0])  # 0..23 -> sum, n
    by_bucket = defaultdict(lambda: [0.0, 0])  # bucket -> sum, n

    with path.open("r", encoding="utf-8") as f:
        reader = csv.reader(f)
        next(reader)
        for dt_str, val_str in reader:
            val = float(val_str)
            dt = datetime.strptime(dt_str, "%Y-%m-%d %H:%M:%S")

            total_mw += val
            count += 1
            if val < min_mw:
                min_mw = val
            if val > max_mw:
                max_mw = val
            if not min_dt or dt_str < min_dt:
                min_dt = dt_str
            if not max_dt or dt_str > max_dt:
                max_dt = dt_str

            yr = dt.year
            if 2006 <= yr <= 2017:
                overlap_total_mw += val
                overlap_count += 1

            y_acc = by_year[yr]
            y_acc[0] += val
            y_acc[1] += 1
            if val > y_acc[2]:
                y_acc[2] = val

            by_month_avg[dt.month][0] += val
            by_month_avg[dt.month][1] += 1

            ym_key = f"{yr:04d}-{dt.month:02d}"
            by_year_month[ym_key][0] += val
            by_year_month[ym_key][1] += 1

            by_weekday[dt.weekday()][0] += val
            by_weekday[dt.weekday()][1] += 1

            by_hour[dt.hour][0] += val
            by_hour[dt.hour][1] += 1

            bucket = get_bucket(dt.hour)
            by_bucket[bucket][0] += val
            by_bucket[bucket][1] += 1

    return {
        "summary": {
            "records": count,
            "start": min_dt[:10],
            "end": max_dt[:10],
            "meanMW": round(total_mw / count, 1),
            "minMW": round(min_mw, 1),
            "maxMW": round(max_mw, 1),
            "totalTWh": round(total_mw / 1_000_000, 2),
            "overlapMeanMW": round(overlap_total_mw / overlap_count, 1),
            "overlapTotalTWh": round(overlap_total_mw / 1_000_000, 2),
        },
        "annual": {
            str(yr): {
                "meanMW": round(acc[0] / acc[1], 1),
                "maxMW": round(acc[2], 1),
                "totalTWh": round(acc[0] / 1_000_000, 2),
                "records": acc[1],
            }
            for yr, acc in sorted(by_year.items())
        },
        "seasonalMonth": [
            round(by_month_avg[m][0] / by_month_avg[m][1], 1) for m in range(1, 13)
        ],
        "yearMonth": {
            ym: round(acc[0] / acc[1], 1) for ym, acc in sorted(by_year_month.items())
        },
        "weekday": [
            round(by_weekday[d][0] / by_weekday[d][1], 1) for d in range(7)
        ],
        "hourly": [
            round(by_hour[h][0] / by_hour[h][1], 1) for h in range(24)
        ],
        "timeBucketTWh": {
            label: round(by_bucket[label][0] / 1_000_000, 2) for label, _ in TIME_BUCKETS
        },
    }


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    payload = {
        "metadata": {
            "title": "PJM Interconnection Hourly Energy Consumption",
            "source": "Kaggle - Hourly Energy Consumption (Rob Mulla / PJM Interconnection LLC)",
            "sourceUrl": "https://www.kaggle.com/datasets/robikscube/hourly-energy-consumption",
            "overlapRange": "2006–2017 (12 tahun penuh untuk perbandingan setara)",
            "months": ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"],
            "weekdays": ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"],
            "timeBuckets": [label for label, _ in TIME_BUCKETS],
            "yearsOverlap": [str(y) for y in range(2006, 2019)],
        },
        "regions": {},
    }

    total_records = 0
    for code, meta in REGIONS.items():
        agg = aggregate_region(meta["file"])
        total_records += agg["summary"]["records"]
        payload["regions"][code] = {
            "code": code,
            "name": meta["name"],
            "description": meta["description"],
            **agg,
        }

    payload["metadata"]["totalRecords"] = total_records

    json_path = OUT_DIR / "pjm_energy_summary.json"
    json_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")

    js_path = OUT_DIR / "energy-data.js"
    js_content = (
        "// Auto-generated from PJME_hourly.csv, AEP_hourly.csv, and DOM_hourly.csv\n"
        f"window.PJM_ENERGY_DATA = {json.dumps(payload, ensure_ascii=False)};\n"
    )
    js_path.write_text(js_content, encoding="utf-8")
    print(f"Generated {json_path} ({json_path.stat().st_size} bytes) and {js_path} ({js_path.stat().st_size} bytes)")
    print(f"Total records aggregated: {total_records:,}")


if __name__ == "__main__":
    main()
