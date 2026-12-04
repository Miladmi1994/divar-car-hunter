import { useState } from "react";
import { CheckCircle2, Send, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { Input } from "@/components/ui/input";

const STORAGE_KEY = "divar_hunter_telegram_cfg";

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as { token?: string; chatId?: string };
  } catch {
    // ignore
  }
  return {};
}

export function TelegramSetup() {
  const saved = loadSaved();
  const [token, setToken] = useState(saved.token ?? "");
  const [chatId, setChatId] = useState(saved.chatId ?? "");
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [sending, setSending] = useState(false);

  const handleSaveLocal = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ token: token.trim(), chatId: chatId.trim() }));
    setStatus({ ok: true, message: "در مرورگر شما ذخیره شد (برای تست سریع)." });
  };

  const handleTestSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanToken = token.trim();
    const cleanChat = chatId.trim();
    if (!cleanToken || !cleanChat) {
      setStatus({ ok: false, message: "لطفاً هر دو فیلد توکن و آیدی چت را وارد کنید." });
      return;
    }

    setSending(true);
    setStatus(null);
    handleSaveLocal();

    try {
      const res = await fetch(`https://api.telegram.org/bot${cleanToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: cleanChat,
          text: "✅ اتصال شکارچی خودرو دیوار با موفقیت برقرار شد!\nاز این پس آگهی‌های خوش‌قیمت برایتان ارسال می‌شود.",
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setStatus({ ok: true, message: "پیام آزمایشی با موفقیت به تلگرام ارسال شد!" });
      } else {
        setStatus({ ok: false, message: `خطای تلگرام: ${data.description || "نامشخص"}` });
      }
    } catch {
      setStatus({
        ok: false,
        message: "ارسال از مرورگر انجام نشد (احتمالاً به دلیل فیلترینگ تلگرام روی سیستم شما؛ روی GitHub Actions بدون مشکل کار می‌کند).",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle>تنظیمات و تست ربات تلگرام</CardTitle>
            <Badge variant="outline" className="gap-1">
              <ShieldCheck className="size-3.5" />
              ذخیره امن در گیت‌هاب
            </Badge>
          </div>
          <CardDescription>
            اطلاعات ربات را اینجا تست کنید و سپس در GitHub Secrets مخزن خود قرار دهید تا ربات هر ۱۵ دقیقه پیام بفرستد.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void handleTestSend(e)} className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-foreground">توکن ربات (<code dir="ltr">TELEGRAM_BOT_TOKEN</code>)</label>
                <CopyButton value="TELEGRAM_BOT_TOKEN" label="کپی نام" />
              </div>
              <Input
                dir="ltr"
                type="password"
                placeholder="123456789:ABCdefGHIjklMNOpqrsTUVwxyz"
                value={token}
                onChange={(e) => setToken(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-foreground">آیدی عددی چت (<code dir="ltr">TELEGRAM_CHAT_ID</code>)</label>
                <CopyButton value="TELEGRAM_CHAT_ID" label="کپی نام" />
              </div>
              <Input
                dir="ltr"
                placeholder="مثلاً: 123456789 یا -1001234567890"
                value={chatId}
                onChange={(e) => setChatId(e.target.value)}
              />
            </div>

            {status && (
              <div
                className={`rounded-lg border p-3 text-xs leading-relaxed ${
                  status.ok
                    ? "border-success/40 bg-success/10 text-success"
                    : "border-destructive/40 bg-destructive/10 text-destructive"
                }`}
              >
                {status.message}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={sending} className="gap-1.5">
                <Send className="size-4" />
                {sending ? "در حال ارسال..." : "ارسال پیام آزمایشی"}
              </Button>
              <Button type="button" variant="outline" onClick={handleSaveLocal}>
                ذخیره موقت در مرورگر
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>راهنمای سریع دریافت توکن و اتصال به گیت‌هاب</CardTitle>
          <CardDescription>فقط یک‌بار در ۲ دقیقه انجام می‌شود</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm leading-7 text-muted-foreground">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-1 size-4 shrink-0 text-primary" />
            <p>
              در تلگرام به ربات <code dir="ltr">@BotFather</code> پیام بدهید، دستور <code dir="ltr">/newbot</code> را بزنید و توکن دریافتی را در فیلد <code dir="ltr">TELEGRAM_BOT_TOKEN</code> بگذارید.
            </p>
          </div>
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-1 size-4 shrink-0 text-primary" />
            <p>
              به ربات جدیدتان یک بار <code dir="ltr">/start</code> بفرستید و آیدی عددی خودتان را از <code dir="ltr">@userinfobot</code> بگیرید.
            </p>
          </div>
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-1 size-4 shrink-0 text-primary" />
            <p>
              در مخزن گیت‌هاب خود به مسیر <strong className="text-foreground">Settings &gt; Secrets and variables &gt; Actions</strong> بروید و این دو مقدار را با نام دقیق ثبت کنید.
            </p>
          </div>
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-1 size-4 shrink-0 text-primary" />
            <p>
              برای داشبورد آنلاین، در <strong className="text-foreground">Settings &gt; Pages</strong> گزینه Source را روی <strong className="text-foreground">GitHub Actions</strong> بگذارید.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
