import { useEffect, useRef, useState } from "react";
import { Download, ExternalLink, Info, Plus, Sparkles, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { faNumber } from "@/lib/utils";
import type { WatchItem, WatchlistPayload } from "../types";
import { CityPicker } from "./CityPicker";

interface WatchlistBuilderProps {
  initialData: WatchlistPayload;
  onChange?: (next: WatchlistPayload) => void;
}

const CITY_LABELS: Record<string, string> = {
  tehran: "تهران",
  karaj: "کرج",
  mashhad: "مشهد",
  isfahan: "اصفهان",
  shiraz: "شیراز",
  tabriz: "تبریز",
};

const PRESETS = [
  { label: "پژو ۲۰۶ اقتصادی", name: "پژو ۲۰۶ تیپ ۵ سالم", query: "پژو 206", minM: "700", maxM: "1600", km: "140000", gearbox: "دنده‌ای" },
  { label: "پژو ۲۰۷ اتومات", name: "پژو ۲۰۷ اتوماتیک", query: "پژو 207", minM: "1500", maxM: "2700", km: "90000", gearbox: "اتوماتیک" },
  { label: "دنا پلاس توربو", name: "دنا پلاس کم‌کارکرد", query: "دنا پلاس", minM: "2000", maxM: "3600", km: "90000", gearbox: "" },
  { label: "تارا / شاهین", name: "تارا سالم", query: "تارا", minM: "1600", maxM: "2800", km: "80000", gearbox: "" },
  { label: "کوئیک / ساینا", name: "کوئیک کم‌کارکرد", query: "کوئیک", minM: "600", maxM: "1300", km: "100000", gearbox: "دنده‌ای" },
];

const BODY_TYPE_OPTIONS = [
  { value: "", label: "همه بدنه‌ها" },
  { value: "سدان", label: "سدان" },
  { value: "هاچ بک", label: "هاچ‌بک" },
  { value: "شاسی بلند", label: "شاسی‌بلند" },
  { value: "کوپه", label: "کوپه" },
  { value: "وانت", label: "وانت" },
];

const GEARBOX_CHIPS = [
  { value: "", label: "همه" },
  { value: "دنده‌ای", label: "دنده‌ای" },
  { value: "اتوماتیک", label: "اتوماتیک" },
];

const SELLER_CHIPS = [
  { value: "personal", label: "فقط شخصی" },
  { value: "shop", label: "فقط نمایشگاه" },
  { value: "", label: "هر دو" },
];

const CHASSIS_OPTIONS = [
  { value: "", label: "همه وضعیت‌ها" },
  { value: "هر دو سالم و پلمب", label: "شاسی جلو و عقب سالم و پلمب" },
];

const BODY_STATUS_OPTIONS = [
  { value: "", label: "همه وضعیت‌های رنگ" },
  { value: "سالم و بی‌خط و خش", label: "سالم و بی‌خط و خش" },
  { value: "خط و خش جزیی", label: "خط و خش جزیی" },
];

function formatMillionFa(mStr: string): string {
  const m = Number(mStr);
  if (!m || m <= 0) return "بدون محدودیت";
  if (m >= 1000) {
    const b = Math.floor(m / 1000);
    const rem = m % 1000;
    return rem > 0
      ? `${faNumber(b)} میلیارد و ${faNumber(rem)} میلیون تومان`
      : `${faNumber(b)} میلیارد تومان`;
  }
  return `${faNumber(m)} میلیون تومان`;
}

export function WatchlistBuilder({ initialData, onChange }: WatchlistBuilderProps) {
  const [watchlist, setWatchlist] = useState<WatchlistPayload>(initialData);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const skipNextSyncRef = useRef(false);

  useEffect(() => {
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }
    setWatchlist(initialData);
    setHasUnsavedChanges(false);
  }, [initialData]);

  const updateWatchlist = (updater: (prev: WatchlistPayload) => WatchlistPayload) => {
    const next = updater(watchlist);
    setWatchlist(next);
    setHasUnsavedChanges(true);
    if (onChange) {
      skipNextSyncRef.current = true;
      onChange(next);
    }
  };
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [cities, setCities] = useState<string[]>(["تهران"]);
  const [minPriceMillion, setMinPriceMillion] = useState("700");
  const [maxPriceMillion, setMaxPriceMillion] = useState("1800");
  const [maxMileage, setMaxMileage] = useState("120000");
  const [bodyType, setBodyType] = useState("");
  const [gearbox, setGearbox] = useState("");
  const [sellerType, setSellerType] = useState("personal");
  const [chassisStatus, setChassisStatus] = useState("");
  const [bodyStatus, setBodyStatus] = useState("");
  const [onlyPhoto, setOnlyPhoto] = useState(true);
  const [excludeInstallment, setExcludeInstallment] = useState(true);

  const applyPreset = (p: (typeof PRESETS)[number]) => {
    setName(p.name);
    setQuery(p.query);
    setMinPriceMillion(p.minM);
    setMaxPriceMillion(p.maxM);
    setMaxMileage(p.km);
    setGearbox(p.gearbox);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const selectedCities = cities.length > 0 ? cities : ["تهران"];
    const id = `watch-${Date.now().toString(36)}`;
    const cityLabel = selectedCities.map((c) => CITY_LABELS[c] ?? c).join("، ");
    const cleanQuery = query.trim();
    const nextItem: WatchItem = {
      id,
      name: name.trim() || `${cleanQuery || "همه خودروها"} (${cityLabel})`,
      enabled: true,
      ...(selectedCities.length === 1
        ? { city: selectedCities[0] }
        : { city: selectedCities[0], cities: selectedCities }),
      ...(cleanQuery ? { query: cleanQuery } : {}),
      min_price_toman: Number(minPriceMillion || 0) * 1_000_000 || undefined,
      max_price_toman: Number(maxPriceMillion || 0) * 1_000_000 || undefined,
      max_mileage_km: Number(maxMileage || 0) || undefined,
      body_type: bodyType ? [bodyType] : undefined,
      gearbox: gearbox || undefined,
      chassis_status: chassisStatus || undefined,
      body_status: bodyStatus ? [bodyStatus] : undefined,
      seller_type: sellerType === "personal" || sellerType === "shop" ? sellerType : undefined,
      installment: excludeInstallment ? false : undefined,
      only_photo: onlyPhoto,
      pages: 2,
    };
    updateWatchlist((prev) => ({ ...prev, watches: [...prev.watches, nextItem] }));
    setName("");
    setQuery("");
  };

  const toggleWatch = (id: string) => {
    updateWatchlist((prev) => ({
      ...prev,
      watches: prev.watches.map((w) => (w.id === id ? { ...w, enabled: !w.enabled } : w)),
    }));
  };

  const removeWatch = (id: string) => {
    updateWatchlist((prev) => ({
      ...prev,
      watches: prev.watches.filter((w) => w.id !== id),
    }));
  };

  const jsonOutput = JSON.stringify(watchlist, null, 2);

  const handleDownloadJson = () => {
    const blob = new Blob([jsonOutput], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "watchlist.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="overflow-visible">
        <CardHeader>
          <CardTitle>ساخت فیلتر هوشمند خودرو</CardTitle>
          <CardDescription>
            از قالب‌های آماده استفاده کنید یا مشخصات دلخواه خودتان را بسازید و در <code dir="ltr">data/watchlist.json</code> بگذارید.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 overflow-visible">
          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Sparkles className="size-3.5 text-brand" />
              قالب‌های آماده (با یک کلیک پر می‌شوند):
            </p>
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className="rounded-full border border-border bg-secondary/60 px-3 py-1 text-xs font-medium whitespace-nowrap text-foreground transition hover:border-brand/50 hover:bg-brand/15 hover:text-brand"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">نام فیلتر</label>
                <Input
                  placeholder="مثلاً: پژو ۲۰۷ اتومات سفید"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">عبارت جست‌وجو در دیوار (اختیاری)</label>
                <Input
                  placeholder="خالی = همه خودروهای مطابق فیلتر"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">شهرها (تا ۵ شهر)</label>
                <CityPicker
                  multiple
                  maxSelect={5}
                  values={cities}
                  onChangeMultiple={setCities}
                  placeholder="انتخاب شهرها…"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">حداقل بودجه (میلیون)</label>
                <Input
                  type="number"
                  dir="ltr"
                  value={minPriceMillion}
                  onChange={(e) => setMinPriceMillion(e.target.value)}
                />
                <p className="text-[11px] text-muted-foreground">{formatMillionFa(minPriceMillion)}</p>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">سقف بودجه (میلیون)</label>
                <Input
                  type="number"
                  dir="ltr"
                  value={maxPriceMillion}
                  onChange={(e) => setMaxPriceMillion(e.target.value)}
                />
                <p className="text-[11px] text-muted-foreground">{formatMillionFa(maxPriceMillion)}</p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">گیربکس</label>
                <div className="flex flex-wrap gap-1.5">
                  {GEARBOX_CHIPS.map((g) => (
                    <button
                      key={g.label}
                      type="button"
                      onClick={() => setGearbox(g.value)}
                      className={`rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap transition ${
                        gearbox === g.value
                          ? "border-brand/50 bg-brand/15 text-brand"
                          : "border-input bg-field text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">نوع فروشنده</label>
                <div className="flex flex-wrap gap-1.5">
                  {SELLER_CHIPS.map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => setSellerType(s.value)}
                      className={`rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap transition ${
                        sellerType === s.value
                          ? "border-brand/50 bg-brand/15 text-brand"
                          : "border-input bg-field text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">حداکثر کارکرد (km)</label>
                <Input
                  type="number"
                  dir="ltr"
                  value={maxMileage}
                  onChange={(e) => setMaxMileage(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">نوع بدنه</label>
                <Select options={BODY_TYPE_OPTIONS} value={bodyType} onChange={(e) => setBodyType(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">وضعیت شاسی</label>
                <Select options={CHASSIS_OPTIONS} value={chassisStatus} onChange={(e) => setChassisStatus(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">وضعیت بدنه</label>
                <Select options={BODY_STATUS_OPTIONS} value={bodyStatus} onChange={(e) => setBodyStatus(e.target.value)} />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 rounded-lg border border-border/80 bg-muted/30 px-4 py-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium whitespace-nowrap text-foreground">
                <Switch checked={onlyPhoto} onCheckedChange={setOnlyPhoto} />
                فقط آگهی عکس‌دار
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium whitespace-nowrap text-foreground">
                <Switch checked={excludeInstallment} onCheckedChange={setExcludeInstallment} />
                حذف اقساطی
              </label>
            </div>

            <Button type="submit" className="w-full gap-1.5 sm:w-auto">
              <Plus className="size-4" />
              افزودن به لیست رصد
            </Button>
          </form>

          <div className="space-y-2.5 border-t border-border/60 pt-4">
            <h4 className="text-sm font-medium text-foreground">فیلترهای فعال ({faNumber(watchlist.watches.length)})</h4>
            {watchlist.watches.map((w) => (
              <div
                key={w.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background/60 p-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-sm font-medium">{w.name}</span>
                    <Badge variant="outline" className="text-[11px] whitespace-nowrap">
                      {w.cities && w.cities.length > 0
                        ? w.cities.map((c) => CITY_LABELS[c] ?? c).join("، ")
                        : CITY_LABELS[w.city ?? ""] ?? w.city ?? "تهران"}
                    </Badge>
                    {w.gearbox && (
                      <Badge variant="secondary" className="text-[11px] whitespace-nowrap">
                        {w.gearbox}
                      </Badge>
                    )}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    جست‌وجو: {w.query || "همه خودروها"}
                    {w.max_price_toman ? ` · سقف ${faNumber(Math.round(w.max_price_toman / 1e6))} میلیون` : ""}
                    {w.max_mileage_km ? ` · تا ${faNumber(w.max_mileage_km)} km` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Switch checked={w.enabled} onCheckedChange={() => toggleWatch(w.id)} />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="حذف فیلتر"
                    onClick={() => removeWatch(w.id)}
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="flex flex-col">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>خروجی <code dir="ltr">watchlist.json</code></CardTitle>
            <CardDescription>کپی یا دانلود کنید و در گیت‌هاب جایگزین کنید</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleDownloadJson} className="gap-1.5 whitespace-nowrap">
              <Download className="size-3.5" />
              دانلود فایل
            </Button>
            <CopyButton value={jsonOutput} label="کپی JSON" />
            <a
              href="https://github.com/Miladmi1994/divar-car-hunter/edit/main/data/watchlist.json"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-brand/40 bg-brand/10 px-3 text-xs font-medium whitespace-nowrap text-brand transition hover:bg-brand/20"
            >
              <ExternalLink className="size-3.5" />
              ویرایش در گیت‌هاب
            </a>
          </div>
        </CardHeader>
        <CardContent className="flex-1 space-y-3">
          {hasUnsavedChanges && (
            <div className="flex items-start gap-2 rounded-lg border border-brand/40 bg-brand/10 p-3 text-xs leading-relaxed text-foreground">
              <Info className="mt-0.5 size-4 shrink-0 text-brand" />
              <span>
                تغییرات شما فقط پیش‌نمایش است. برای اینکه اسکن دیوار با فیلترهای جدید اجرا شود، JSON زیر را کپی کرده و در فایل{" "}
                <code dir="ltr" className="font-semibold">data/watchlist.json</code> در گیت‌هاب جایگزین و کامیت کنید؛ بلافاصله بعد از کامیت، اسکن خودکار اجرا می‌شود.
              </span>
            </div>
          )}
          <pre
            dir="ltr"
            className="max-h-[600px] overflow-auto rounded-lg border border-border bg-muted/50 p-4 text-xs leading-relaxed text-foreground"
          >
            {jsonOutput}
          </pre>
        </CardContent>
      </Card>
    </div>
  );
}
