import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Combobox } from "@/components/ui/combobox";
import { CopyButton } from "@/components/ui/copy-button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { PROVINCES } from "@/lib/iran-divisions";
import { faNumber } from "@/lib/utils";
import type { WatchItem, WatchlistPayload } from "../types";

interface WatchlistBuilderProps {
  initialData: WatchlistPayload;
}

const ALL_CITIES = Array.from(new Set(PROVINCES.flatMap((p) => p.cities)));

const CITY_LABELS: Record<string, string> = {
  tehran: "تهران",
  karaj: "کرج",
  mashhad: "مشهد",
  isfahan: "اصفهان",
  shiraz: "شیراز",
  tabriz: "تبریز",
};

const BODY_TYPE_OPTIONS = [
  { value: "", label: "همه بدنه ها" },
  { value: "سدان", label: "سدان" },
  { value: "هاچ بک", label: "هاچ‌بک" },
  { value: "شاسی بلند", label: "شاسی‌بلند" },
  { value: "کوپه", label: "کوپه" },
  { value: "وانت", label: "وانت" },
];

const GEARBOX_OPTIONS = [
  { value: "", label: "همه گیربکس‌ها" },
  { value: "دنده‌ای", label: "دنده‌ای" },
  { value: "اتوماتیک", label: "اتوماتیک" },
];

const SELLER_OPTIONS = [
  { value: "personal", label: "فقط فروشنده شخصی" },
  { value: "shop", label: "فقط نمایشگاه" },
  { value: "", label: "شخصی و نمایشگاه" },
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

export function WatchlistBuilder({ initialData }: WatchlistBuilderProps) {
  const [watchlist, setWatchlist] = useState<WatchlistPayload>(initialData);
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("تهران");
  const [minPriceMillion, setMinPriceMillion] = useState("500");
  const [maxPriceMillion, setMaxPriceMillion] = useState("1800");
  const [maxMileage, setMaxMileage] = useState("120000");
  const [bodyType, setBodyType] = useState("");
  const [gearbox, setGearbox] = useState("");
  const [sellerType, setSellerType] = useState("personal");
  const [chassisStatus, setChassisStatus] = useState("");
  const [bodyStatus, setBodyStatus] = useState("");
  const [onlyPhoto, setOnlyPhoto] = useState(true);
  const [excludeInstallment, setExcludeInstallment] = useState(true);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    const selectedCity = city.trim() || "تهران";
    const id = `watch-${Date.now().toString(36)}`;
    const nextItem: WatchItem = {
      id,
      name: name.trim() || `${query.trim()} (${CITY_LABELS[selectedCity] ?? selectedCity})`,
      enabled: true,
      city: selectedCity,
      query: query.trim(),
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
    setWatchlist((prev) => ({ ...prev, watches: [...prev.watches, nextItem] }));
    setName("");
    setQuery("");
  };

  const toggleWatch = (id: string) => {
    setWatchlist((prev) => ({
      ...prev,
      watches: prev.watches.map((w) => (w.id === id ? { ...w, enabled: !w.enabled } : w)),
    }));
  };

  const removeWatch = (id: string) => {
    setWatchlist((prev) => ({
      ...prev,
      watches: prev.watches.filter((w) => w.id !== id),
    }));
  };

  const jsonOutput = JSON.stringify(watchlist, null, 2);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>افزودن فیلتر خودرو جدید</CardTitle>
          <CardDescription>
            مشخصات فنی و قیمتی خودرو را تنظیم کنید و خروجی JSON را در <code dir="ltr">data/watchlist.json</code> بگذارید.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">نام دلخواه فیلتر</label>
                <Input
                  placeholder="مثلاً: پژو ۲۰۷ اتومات سفید"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">عبارت جست‌وجو در دیوار *</label>
                <Input
                  required
                  placeholder="مثلاً: پژو 207"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">شهر (همه شهرهای ایران)</label>
                <Combobox
                  options={ALL_CITIES}
                  value={city}
                  onChange={setCity}
                  placeholder="جست‌وجوی شهر…"
                  emptyText="شهری پیدا نشد"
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
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">سقف بودجه (میلیون)</label>
                <Input
                  type="number"
                  dir="ltr"
                  value={maxPriceMillion}
                  onChange={(e) => setMaxPriceMillion(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">حداکثر کارکرد (km)</label>
                <Input
                  type="number"
                  dir="ltr"
                  value={maxMileage}
                  onChange={(e) => setMaxMileage(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">نوع بدنه</label>
                <Select options={BODY_TYPE_OPTIONS} value={bodyType} onChange={(e) => setBodyType(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">گیربکس</label>
                <Select options={GEARBOX_OPTIONS} value={gearbox} onChange={(e) => setGearbox(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">فروشنده</label>
                <Select options={SELLER_OPTIONS} value={sellerType} onChange={(e) => setSellerType(e.target.value)} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">وضعیت شاسی</label>
                <Select options={CHASSIS_OPTIONS} value={chassisStatus} onChange={(e) => setChassisStatus(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">وضعیت بدنه</label>
                <Select options={BODY_STATUS_OPTIONS} value={bodyStatus} onChange={(e) => setBodyStatus(e.target.value)} />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 rounded-lg border border-border/80 bg-muted/30 px-4 py-3">
              <label className="flex items-center gap-2.5 text-xs font-medium text-foreground">
                <Switch checked={onlyPhoto} onCheckedChange={setOnlyPhoto} />
                فقط آگهی‌های عکس‌دار
              </label>
              <label className="flex items-center gap-2.5 text-xs font-medium text-foreground">
                <Switch checked={excludeInstallment} onCheckedChange={setExcludeInstallment} />
                حذف آگهی‌های اقساطی
              </label>
            </div>

            <Button type="submit" className="w-full gap-1.5 sm:w-auto">
              <Plus className="size-4" />
              افزودن به لیست رصد
            </Button>
          </form>

          <div className="mt-6 space-y-2.5">
            <h4 className="text-sm font-medium text-foreground">فیلترهای فعلی ({faNumber(watchlist.watches.length)})</h4>
            {watchlist.watches.map((w) => (
              <div
                key={w.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background/60 p-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-medium">{w.name}</span>
                    <Badge variant="outline" className="text-[11px]">
                      {CITY_LABELS[w.city] ?? w.city}
                    </Badge>
                    {w.gearbox && (
                      <Badge variant="secondary" className="text-[11px]">
                        {w.gearbox}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    جست‌وجو: {w.query}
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
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>خروجی <code dir="ltr">watchlist.json</code></CardTitle>
            <CardDescription>این کد را در گیت‌هاب خود جایگزین کنید</CardDescription>
          </div>
          <CopyButton value={jsonOutput} label="کپی JSON" />
        </CardHeader>
        <CardContent className="flex-1">
          <pre
            dir="ltr"
            className="max-h-[560px] overflow-auto rounded-lg border border-border bg-muted/50 p-4 text-xs leading-relaxed text-foreground"
          >
            {jsonOutput}
          </pre>
        </CardContent>
      </Card>
    </div>
  );
}
