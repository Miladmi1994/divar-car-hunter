# شکارچی هوشمند خودرو دیوار (Divar MCP + Telegram + VibeFarsi)

ابزار رایگان و خودکار برای رصد آگهی‌های خودروی دیوار با استفاده از [Divar MCP](https://github.com/mmdju/divar-mcp)، امتیازدهی هوشمند بر اساس قیمت واقعی بازار، ارسال نوتیفیکیشن فوری به تلگرام و داشبورد فارسی ساخته‌شده با [وایب‌فارسی](https://vibefarsi.ir).

## ساختار پروژه

- `hunter/`: موتور پایتون (بدون نیاز به نصب پکیج خارجی) برای اتصال به `divar-mcp`، سنجش میانه قیمت بازار (`market_price`)، بررسی جزئیات آگهی (`ad_details`)، امتیازدهی و ارسال پیام به تلگرام.
- `data/watchlist.json`: لیست خودروها و فیلترهای جست‌وجو.
- `data/deals.json` و `data/seen.json`: خروجی آگهی‌های شکارشده و توکن‌های دیده‌شده.
- `.github/workflows/hunt.yml`: اجرای خودکار هر ۱۵ دقیقه روی GitHub Actions.
- `.github/workflows/deploy-pages.yml`: انتشار خودکار داشبورد وایب‌فارسی روی GitHub Pages.
- `web/`: داشبورد وب Vite + React + Tailwind v4 + کامپوننت‌های وایب‌فارسی.

## راه‌اندازی رایگان روی GitHub (بدون نیاز به سرور)

1. این پوشه را در یک مخزن (Repository) گیت‌هاب پوش کنید (شاخه `main`).
2. در تنظیمات مخزن، به مسیر **Settings > Secrets and variables > Actions** بروید و دو Secret زیر را اضافه کنید:
   - `TELEGRAM_BOT_TOKEN`: توکن ربات تلگرام (از `@BotFather`)
   - `TELEGRAM_CHAT_ID`: آیدی عددی چت یا کانال تلگرام شما
3. برای فعال‌سازی داشبورد وب، در مسیر **Settings > Pages** گزینه **Source** را روی **GitHub Actions** بگذارید.
4. از تب **Actions** می‌توانید ورک‌فلو `Hunt Divar Cars` و `Deploy Vibe Farsi Dashboard` را یک‌بار دستی اجرا (`Run workflow`) کنید؛ پس از آن هر ۱۵ دقیقه به‌صورت خودکار اجرا می‌شود.

## اجرای آزمایشی روی سیستم شخصی

```bash
# اجرای اسکن بدون ارسال پیام به تلگرام
python hunter/main.py --dry-run

# اجرای داشبورد وب فارسی
cd web
npm run dev
```
