"""Scoring and market-value evaluation for Divar car listings."""

from __future__ import annotations

import re
from typing import Any

POSITIVE_KEYWORDS: list[tuple[str, int, str]] = [
    ("سند دست اول", 8, "سند دست اول"),
    ("تک برگ", 7, "تک‌برگ سند"),
    ("بدون رنگ", 8, "بدون رنگ"),
    ("بی رنگ", 8, "بی‌رنگ"),
    ("بیرنگ", 8, "بی‌رنگ"),
    ("پلمپ", 6, "شاسی پلمپ"),
    ("پلمب", 6, "شاسی پلمب"),
    ("کارشناسی", 4, "دارای کارشناسی"),
    ("فابریک", 4, "فابریک"),
]

NEGATIVE_KEYWORDS: list[tuple[str, int, str]] = [
    ("تصادفی", -35, "تصادفی"),
    ("اوراقی", -45, "اوراقی"),
    ("چپی", -40, "چپی"),
    ("تمام رنگ", -25, "تمام‌رنگ"),
    ("دور رنگ", -15, "دوررنگ"),
    ("دوررنگ", -15, "دوررنگ"),
    ("شاسی خورده", -20, "شاسی ضربه‌خورده"),
    ("حواله", -30, "حواله/ثبت‌نامی"),
    ("پیش فروش", -30, "پیش‌فروش"),
    ("لیزینگ", -25, "لیزینگی"),
    ("مزایده", -20, "مزایده"),
    ("تعویض موتور", -12, "تعویض موتور"),
    ("اقساط", -35, "اقساطی"),
    ("تسهیلات", -35, "تسهیلات/اقساط"),
    ("فروش ویژه", -25, "فروش ویژه/نمایندگی"),
    ("وام", -25, "وام/اقساط"),
]


def _extract_mileage_km(ad: dict[str, Any], details: dict[str, Any] | None = None) -> int | None:
    for source in (details, ad):
        if not source:
            continue
        for key in ("mileage_km", "mileage"):
            val = source.get(key)
            if isinstance(val, (int, float)) and val >= 0:
                return int(val)
        specs = source.get("specs") or []
        if isinstance(specs, list):
            for spec in specs:
                if isinstance(spec, dict) and "کارکرد" in str(spec.get("title", "")):
                    digits = re.sub(r"[^\d]", "", str(spec.get("value", "")))
                    if digits:
                        return int(digits)
    return None


def score_ad(
    ad: dict[str, Any],
    market_median_toman: int | None,
    details: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Return deal score (0-100), market discount %, label, and extracted flags."""
    price = ad.get("price_toman")
    is_placeholder = bool(ad.get("price_is_placeholder"))
    flags: list[str] = []

    if is_placeholder:
        return {
            "score": 0,
            "discount_pct": None,
            "price_label": "قیمت صوری",
            "flags": ["قیمت غیرواقعی/صوری"],
            "mileage_km": _extract_mileage_km(ad, details),
        }

    if price is None:
        return {
            "score": 20,
            "discount_pct": None,
            "price_label": "توافقی",
            "flags": ["قیمت توافقی"],
            "mileage_km": _extract_mileage_km(ad, details),
        }

    score = 50.0
    discount_pct: float | None = None

    if market_median_toman and market_median_toman > 0:
        discount_pct = round(((market_median_toman - price) / market_median_toman) * 100, 1)
        if discount_pct >= 15:
            score += 32
            price_label = "شکار زیر قیمت بازار"
        elif discount_pct >= 7:
            score += 22
            price_label = "خوش‌قیمت"
        elif discount_pct >= 0:
            score += 10
            price_label = "منصفانه"
        elif discount_pct >= -10:
            score -= 8
            price_label = "کمی بالاتر از بازار"
        else:
            score -= 22
            price_label = "گران‌تر از بازار"
    else:
        price_label = "بدون شاخص بازار"

    # Seller type bonus
    seller_type = (details or {}).get("seller_type") or ad.get("seller_type")
    if seller_type == "personal":
        score += 8
        flags.append("فروشنده شخصی")
    elif seller_type == "shop":
        flags.append("نمایشگاه")

    # Mileage bonus/penalty
    mileage_km = _extract_mileage_km(ad, details)
    if mileage_km is not None:
        if 100 <= mileage_km <= 40_000:
            score += 8
            flags.append("کم‌کارکرد")
        elif 40_000 < mileage_km <= 90_000:
            score += 4
        elif mileage_km >= 200_000:
            score -= 8
            flags.append("کارکرد بالا")

    # Text inspection
    text_parts = [
        str(ad.get("title") or ""),
        str(ad.get("subtitle") or ""),
        str((details or {}).get("description") or ""),
    ]
    full_text = " ".join(text_parts)

    seen_flags: set[str] = set(flags)
    for kw, delta, label in POSITIVE_KEYWORDS:
        if kw in full_text and label not in seen_flags:
            score += delta
            flags.append(label)
            seen_flags.add(label)

    for kw, delta, label in NEGATIVE_KEYWORDS:
        if kw in full_text and label not in seen_flags:
            score += delta
            flags.append(label)
            seen_flags.add(label)

    clamped = max(0, min(100, int(round(score))))
    return {
        "score": clamped,
        "discount_pct": discount_pct,
        "price_label": price_label,
        "flags": flags,
        "mileage_km": mileage_km,
    }
