"""Main runner for the Divar Car Hunter."""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from mcp_client import DivarMCPClient
from scoring import score_ad
from telegram_bot import format_deal_message, send_telegram_message

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"
WATCHLIST_PATH = DATA_DIR / "watchlist.json"
SEEN_PATH = DATA_DIR / "seen.json"
DEALS_PATH = DATA_DIR / "deals.json"


def _load_json(path: Path, default: Any) -> Any:
    if not path.exists():
        return default
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def _save_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def _build_search_args(watch: dict[str, Any]) -> dict[str, Any]:
    allowed_keys = (
        "query",
        "city",
        "cities",
        "districts",
        "min_price_toman",
        "max_price_toman",
        "brand_model",
        "min_mileage_km",
        "max_mileage_km",
        "body_type",
        "color",
        "fuel_type",
        "gearbox",
        "chassis_status",
        "motor_status",
        "body_status",
        "seller_type",
        "only_photo",
        "pages",
        "limit",
    )
    args: dict[str, Any] = {"category": "light", "sort": "newest", "limit": 20}
    for key in allowed_keys:
        if key in watch and watch[key] is not None:
            args[key] = watch[key]
    return args


def _fetch_market_snapshot(client: DivarMCPClient, watch: dict[str, Any]) -> dict[str, Any]:
    if not watch.get("brand_model") and not watch.get("query"):
        return {
            "median_toman": None,
            "p25_toman": None,
            "p75_toman": None,
            "min_toman": None,
            "max_toman": None,
            "sample_size": 0,
        }
    args: dict[str, Any] = {
        "category": "light",
        "city": watch.get("city", "tehran"),
    }
    if watch.get("brand_model"):
        args["brand_model"] = watch["brand_model"]
    elif watch.get("query"):
        args["query"] = watch["query"]
    try:
        res = client.market_price(args)
        sample = res.get("sample") or {}
        return {
            "median_toman": int(sample["median_toman"]) if sample.get("median_toman") else None,
            "p25_toman": int(sample["p25_toman"]) if sample.get("p25_toman") else None,
            "p75_toman": int(sample["p75_toman"]) if sample.get("p75_toman") else None,
            "min_toman": int(sample["min_toman"]) if sample.get("min_toman") else None,
            "max_toman": int(sample["max_toman"]) if sample.get("max_toman") else None,
            "sample_size": int(sample.get("priced_ads") or 0),
        }
    except Exception as exc:
        print(f"[warn] market_price failed for {watch.get('id')}: {exc}")
        return {
            "median_toman": None,
            "p25_toman": None,
            "p75_toman": None,
            "min_toman": None,
            "max_toman": None,
            "sample_size": 0,
        }


def run_hunt(dry_run: bool = False) -> None:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

    watchlist = _load_json(WATCHLIST_PATH, {"settings": {}, "watches": []})
    seen_data = _load_json(SEEN_PATH, {"tokens": {}, "updated_at": None})
    deals_data = _load_json(DEALS_PATH, {"last_scan_at": None, "stats": {}, "market_snapshots": [], "deals": []})

    settings = watchlist.get("settings", {})
    min_deal_score = int(settings.get("min_deal_score", 55))
    max_details_per_run = int(settings.get("max_details_per_run", 6))
    max_deals_stored = int(settings.get("max_deals_stored", 100))
    notify_only_priced = bool(settings.get("notify_only_priced", True))

    seen_tokens: dict[str, Any] = seen_data.get("tokens", {})
    existing_deals: list[dict[str, Any]] = deals_data.get("deals", [])
    existing_by_token = {d["token"]: d for d in existing_deals if d.get("token")}

    client = DivarMCPClient()
    now_iso = datetime.now(timezone.utc).isoformat()
    total_scanned = 0
    details_fetched = 0
    notifications_sent = 0
    market_snapshots: list[dict[str, Any]] = []

    for watch in watchlist.get("watches", []):
        if not watch.get("enabled", True):
            continue

        watch_id = watch.get("id") or watch.get("query") or "watch"
        watch_name = watch.get("name") or watch_id
        city = watch.get("city", "tehran")

        snap = _fetch_market_snapshot(client, watch)
        median_toman = snap["median_toman"]
        market_snapshots.append(
            {
                "watch_id": watch_id,
                "watch_name": watch_name,
                "city": city,
                **snap,
            }
        )

        search_args = _build_search_args(watch)
        search_res = client.search_ads(search_args)
        items = search_res.get("items") or []
        total_scanned += len(items)
        print(f"[scan] {watch_name}: {len(items)} items (market median: {median_toman})")

        candidates: list[tuple[dict[str, Any], dict[str, Any], bool]] = []
        for ad in items:
            token = ad.get("token")
            if not token:
                continue
            price = ad.get("price_toman")
            prev = seen_tokens.get(token)
            price_dropped = bool(
                prev
                and prev.get("price_toman") is not None
                and price is not None
                and price < prev["price_toman"]
            )
            if prev and not price_dropped:
                continue

            initial_eval = score_ad(ad, median_toman)
            candidates.append((ad, initial_eval, price_dropped))

        # Sort candidates so we only spend ad_details budget on the best ones
        candidates.sort(key=lambda c: c[1]["score"], reverse=True)

        for ad, initial_eval, price_dropped in candidates:
            token = ad["token"]
            details = None
            if details_fetched < max_details_per_run and initial_eval["score"] >= min_deal_score - 10:
                try:
                    details = client.ad_details(token)
                    details_fetched += 1
                except Exception as exc:
                    print(f"[warn] ad_details failed for {token}: {exc}")

            final_eval = score_ad(ad, median_toman, details)

            raw_images: list[str] = []
            for src in (details, ad):
                if not src:
                    continue
                imgs = src.get("images")
                if isinstance(imgs, list):
                    for img in imgs:
                        if isinstance(img, str) and img and img not in raw_images:
                            raw_images.append(img)
                thumb = src.get("thumbnail")
                if isinstance(thumb, str) and thumb and thumb not in raw_images:
                    raw_images.append(thumb)

            specs_map: dict[str, str] = {}
            if details and isinstance(details.get("specs"), list):
                for sp in details["specs"]:
                    if isinstance(sp, dict) and sp.get("title") and sp.get("value"):
                        specs_map[str(sp["title"])] = str(sp["value"])

            desc_text = ""
            if details and details.get("description"):
                desc_text = str(details["description"]).strip()
                if len(desc_text) > 320:
                    desc_text = desc_text[:317] + "…"

            seller_raw = (details or {}).get("seller_type") or ad.get("seller_type")
            seller_label = "شخصی" if seller_raw == "personal" else "نمایشگاه" if seller_raw == "shop" else None

            deal_record = {
                "token": token,
                "watch_id": watch_id,
                "watch_name": watch_name,
                "title": ad.get("title"),
                "city": city,
                "district": ad.get("district"),
                "price_toman": ad.get("price_toman"),
                "price_is_placeholder": bool(ad.get("price_is_placeholder")),
                "market_median_toman": median_toman,
                "discount_pct": final_eval["discount_pct"],
                "price_label": final_eval["price_label"],
                "score": final_eval["score"],
                "mileage_km": final_eval["mileage_km"],
                "flags": final_eval["flags"],
                "price_dropped": price_dropped,
                "url": ad.get("url"),
                "thumbnail": raw_images[0] if raw_images else None,
                "images": raw_images[:10],
                "description": desc_text or None,
                "specs": specs_map,
                "seller_label": seller_label,
                "has_chat": bool((details or ad).get("has_chat")),
                "found_at": now_iso,
            }

            seen_tokens[token] = {"price_toman": ad.get("price_toman"), "seen_at": now_iso}

            if final_eval["score"] >= min_deal_score:
                existing_by_token[token] = deal_record
                should_notify = (not notify_only_priced) or (ad.get("price_toman") is not None and not ad.get("price_is_placeholder"))
                if should_notify and not dry_run:
                    try:
                        sent = send_telegram_message(format_deal_message(deal_record))
                        if sent:
                            notifications_sent += 1
                    except Exception as exc:
                        print(f"[warn] Telegram send failed for {token}: {exc}")

    # Keep deals sorted by found_at desc, then score desc
    merged_deals = sorted(
        existing_by_token.values(),
        key=lambda d: (d.get("found_at") or "", d.get("score") or 0),
        reverse=True,
    )[:max_deals_stored]

    # Prune seen_tokens if too large
    if len(seen_tokens) > 1500:
        sorted_tokens = sorted(seen_tokens.items(), key=lambda kv: kv[1].get("seen_at") or "", reverse=True)
        seen_tokens = dict(sorted_tokens[:1200])

    discounts = [d["discount_pct"] for d in merged_deals if isinstance(d.get("discount_pct"), (int, float))]
    avg_discount = round(sum(discounts) / len(discounts), 1) if discounts else 0

    _save_json(SEEN_PATH, {"tokens": seen_tokens, "updated_at": now_iso})
    _save_json(
        DEALS_PATH,
        {
            "last_scan_at": now_iso,
            "stats": {
                "total_scanned_last_run": total_scanned,
                "total_deals": len(merged_deals),
                "avg_discount_pct": avg_discount,
            },
            "market_snapshots": market_snapshots,
            "deals": merged_deals,
        },
    )
    print(f"[done] scanned={total_scanned}, deals={len(merged_deals)}, notified={notifications_sent}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Divar Car Hunter")
    parser.add_argument("--dry-run", action="store_true", help="Skip sending Telegram notifications")
    args = parser.parse_args()
    run_hunt(dry_run=args.dry_run)
