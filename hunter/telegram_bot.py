"""Telegram Bot API notifier (stdlib only)."""

from __future__ import annotations

import html
import json
import os
import urllib.request
from typing import Any


def format_toman(amount: int | None) -> str:
    if amount is None:
        return "توافقی"
    return f"{amount:,} تومان"


def format_deal_message(deal: dict[str, Any]) -> str:
    title = html.escape(str(deal.get("title") or "آگهی خودرو"))
    watch_name = html.escape(str(deal.get("watch_name") or ""))
    district = html.escape(str(deal.get("district") or deal.get("city") or "نامشخص"))
    price_str = format_toman(deal.get("price_toman"))
    median_str = format_toman(deal.get("market_median_toman")) if deal.get("market_median_toman") else "نامشخص"

    discount_pct = deal.get("discount_pct")
    if discount_pct is not None:
        if discount_pct > 0:
            diff_str = f"🔥 {discount_pct}% زیر قیمت بازار"
        elif discount_pct < 0:
            diff_str = f"⚠️ {abs(discount_pct)}% بالاتر از بازار"
        else:
            diff_str = "⚖️ هم‌قیمت بازار"
    else:
        diff_str = deal.get("price_label") or ""

    mileage = deal.get("mileage_km")
    mileage_str = f"{mileage:,} کیلومتر" if mileage is not None else "نامشخص"
    score = deal.get("score", 0)
    flags = deal.get("flags") or []
    flags_str = " · ".join(html.escape(f) for f in flags[:5]) if flags else "—"
    url = html.escape(str(deal.get("url") or ""))

    lines = [
        f"🚗 <b>{title}</b>",
        f"📌 فیلتر: {watch_name}",
        f"💰 قیمت: <b>{price_str}</b> ({diff_str})",
        f"📊 میانه بازار: {median_str}",
        f"🛣 کارکرد: {mileage_str} | 📍 {district}",
        f"⭐ امتیاز معامله: <b>{score}/100</b>",
        f"🏷 نکات: {flags_str}",
    ]
    if url:
        lines.append(f'🔗 <a href="{url}">مشاهده آگهی در دیوار</a>')
    return "\n".join(lines)


def send_telegram_message(text: str, bot_token: str | None = None, chat_id: str | None = None) -> bool:
    token = bot_token or os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
    target_chat = chat_id or os.environ.get("TELEGRAM_CHAT_ID", "").strip()
    if not token or not target_chat:
        return False

    endpoint = f"https://api.telegram.org/bot{token}/sendMessage"
    payload = json.dumps(
        {
            "chat_id": target_chat,
            "text": text,
            "parse_mode": "HTML",
            "disable_web_page_preview": False,
        }
    ).encode("utf-8")

    req = urllib.request.Request(
        endpoint,
        data=payload,
        headers={"content-type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=20) as res:
        data = json.loads(res.read().decode("utf-8", "replace"))
    return bool(data.get("ok"))
