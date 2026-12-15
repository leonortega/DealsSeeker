"""Seed a migrated DealsSeeker PostgreSQL database with a synthetic offer corpus.

Usage:
    python test/performance/seed.py <connection-string> <offer-count>

Requires the psycopg driver:  pip install "psycopg[binary]"

Run this while the API is stopped: it writes offers directly to the database so
10k/100k/1M corpora are created in seconds instead of one HTTP request per row.
The API applies the schema migrations on its first start, so start it once
before seeding, stop it, seed, then start it again. The search-text trigger
keeps offers.search_text (and its tsvector) in sync during seeding.
"""

import sys
import time
from datetime import datetime, timezone

try:
    import psycopg
except ImportError as exc:  # pragma: no cover - tooling guidance
    raise SystemExit('psycopg is required: pip install "psycopg[binary]"') from exc

TAGS = ["coffee", "bakery", "tea", "discount", "fresh", "breakfast", "seasonal", "market"]
NAMES = ["Main Street Cafe", "Broadway Market", "Green Leaf Shop", "Corner Bakery"]
NOW = datetime.now(timezone.utc)


def seed(connection_string: str, count: int) -> None:
    if count < 0:
        raise ValueError("offer count must be >= 0")

    started = time.perf_counter()
    with psycopg.connect(connection_string) as connection:
        with connection.cursor() as cursor:
            # Make repeated seeds idempotent for the perf-off-* range.
            cursor.execute("DELETE FROM offers WHERE offer_id LIKE 'perf-off-%'")
            cursor.executemany(
                """
                INSERT INTO offers (
                    offer_id, business_id, business_name, title, description,
                    is_active, lat, lng, positive_availability_count,
                    negative_availability_count, report_count, created_at_utc
                ) VALUES (%s, %s, %s, %s, %s, TRUE, %s, %s, 0, 0, 0, %s)
                """,
                (
                    (
                        f"perf-off-{i}",
                        f"perf-biz-{i}",
                        NAMES[i % len(NAMES)],
                        f"Load test deal {i}",
                        f"Load test deal {i}",
                        40.70 + (i % 100) * 0.001,
                        -74.01 + (i % 100) * 0.001,
                        NOW,
                    )
                    for i in range(count)
                ),
            )
            cursor.executemany(
                """
                INSERT INTO offer_images (
                    offer_id, image_url, mime_type, width, height, sort_order, created_at_utc
                ) VALUES (%s, '/images/offer-placeholder.svg', 'image/svg+xml', 800, 500, 0, %s)
                """,
                ((f"perf-off-{i}", NOW) for i in range(count)),
            )
            cursor.executemany(
                """
                INSERT INTO offer_tags (offer_id, tag) VALUES (%s, %s)
                ON CONFLICT DO NOTHING
                """,
                (
                    (f"perf-off-{i}", TAGS[i % len(TAGS)])
                    for i in range(count)
                ),
            )
        connection.commit()

    elapsed = time.perf_counter() - started
    print(f"Seeded {count} offers into PostgreSQL in {elapsed:.2f}s")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    seed(sys.argv[1], int(sys.argv[2]))
