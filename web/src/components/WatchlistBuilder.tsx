import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CopyButton } from "@/components/ui/copy-button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { faNumber } from "@/lib/utils";
import type { WatchItem, WatchlistPayload } from "../types";

interface WatchlistBuilderProps {
  initialData: WatchlistPayload;
}

const CITY_OPTIONS = [
  { value: "tehran", label: "تهران" },
  { value: "karaj", label: "کرج" },
  { value: "mashhad", label: "مشهد" },
  { value: "isfahan", label: "اصفهان" },
  { value: "shiraz", label: "شیراز" },
  { value: "tabriz", label: "تبریز" },
];

export function WatchlistBuilder({ initialData }: WatchlistBuilderProps) {
  const [watchlist, setWatchlist] = useState<WatchlistPayload>(initialData);
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("tehran");
  const [maxPriceMillion, setMaxPriceMillion] = useState("1500");
  const [maxMileage, setMaxMileage] = useState("120000");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    const id = `${city}-${Date.now().toString(36)}`;
    const nextItem: WatchItem = {
      id,
      name: name.trim() || `${query.trim()} (${CITY_OPTIONS.find((c) => c.value === city)?.label ?? city})`,
      enabled: true,
      city,
      query: query.trim(),
      max_price_toman: Number(maxPriceMillion || 0) * 1_000_000 || undefined,
      max_mileage_km: Number(maxMileage || 0) || undefined,
      seller_type: "personal",
      installment: false,
      only_photo: true,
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
            مشخصات خودرو را وارد کنید و خروجی JSON را در فایل <code dir="ltr">data/watchlist.json</code> جایگذاری کنید.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">نام دلخواه فیلتر</label>
                <Input
                  placeholder="مثلاً: پژو ۲۰۷ اتومات"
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

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">شهر</label>
                <Select options={CITY_OPTIONS} value={city} onChange={(e) => setCity(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">سقف بودجه (میلیون تومان)</label>
                <Input
                  type="number"
                  dir="ltr"
                  value={maxPriceMillion}
                  onChange={(e) => setMaxPriceMillion(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">حداکثر کارکرد (کیلومتر)</label>
                <Input
                  type="number"
                  dir="ltr"
                  value={maxMileage}
                  onChange={(e) => setMaxMileage(e.target.value)}
                />
              </div>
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
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium">{w.name}</span>
                    <Badge variant="outline" className="text-[11px]">
                      {CITY_OPTIONS.find((c) => c.value === w.city)?.label ?? w.city}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    جست‌وجو: {w.query}
                    {w.max_price_toman ? ` · سقف ${faNumber(Math.round(w.max_price_toman / 1e6))} میلیون` : ""}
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
            className="max-h-[440px] overflow-auto rounded-lg border border-border bg-muted/50 p-4 text-xs leading-relaxed text-foreground"
          >
            {jsonOutput}
          </pre>
        </CardContent>
      </Card>
    </div>
  );
}
