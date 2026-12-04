import { useEffect, useMemo, useState } from "react";
import { BarChart3, Car, Filter, RefreshCw, Send, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, compactFa } from "@/components/ui/chart";
import { EmptyState } from "@/components/ui/empty-state";
import { RelativeTime } from "@/components/ui/relative-time";
import { SearchInput } from "@/components/ui/search-input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Stat } from "@/components/ui/stat";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatJalali } from "@/lib/jalali";
import { faNumber, faPercent } from "@/lib/utils";
import { DealCard } from "./components/DealCard";
import { TelegramSetup } from "./components/TelegramSetup";
import { WatchlistBuilder } from "./components/WatchlistBuilder";
import type { DealsPayload, WatchlistPayload } from "./types";

const SORT_OPTIONS = [
  { value: "score", label: "بالاترین امتیاز" },
  { value: "discount", label: "بیشترین تخفیف از بازار" },
  { value: "cheapest", label: "ارزان‌ترین قیمت" },
  { value: "newest", label: "جدیدترین" },
];

export function App() {
  const [dealsData, setDealsData] = useState<DealsPayload | null>(null);
  const [watchlistData, setWatchlistData] = useState<WatchlistPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedWatch, setSelectedWatch] = useState("all");
  const [sortBy, setSortBy] = useState("score");

  const loadData = async () => {
    setLoading(true);
    try {
      const base = import.meta.env.BASE_URL || "/";
      const [dealsRes, watchRes] = await Promise.all([
        fetch(`${base}data/deals.json?t=${Date.now()}`),
        fetch(`${base}data/watchlist.json?t=${Date.now()}`),
      ]);
      if (dealsRes.ok) setDealsData(await dealsRes.json());
      if (watchRes.ok) setWatchlistData(await watchRes.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const watchOptions = useMemo(() => {
    const base = [{ value: "all", label: "همه خودروها" }];
    if (!watchlistData) return base;
    return [
      ...base,
      ...watchlistData.watches.map((w) => ({ value: w.id, label: w.name })),
    ];
  }, [watchlistData]);

  const filteredDeals = useMemo(() => {
    const list = dealsData?.deals ?? [];
    const q = search.trim().toLowerCase();

    const filtered = list.filter((d) => {
      if (selectedWatch !== "all" && d.watch_id !== selectedWatch) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        (d.district ?? "").toLowerCase().includes(q) ||
        d.flags.some((f) => f.toLowerCase().includes(q))
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "discount") return (b.discount_pct ?? -999) - (a.discount_pct ?? -999);
      if (sortBy === "cheapest") return (a.price_toman ?? 1e15) - (b.price_toman ?? 1e15);
      if (sortBy === "newest") return (b.found_at || "").localeCompare(a.found_at || "");
      return b.score - a.score;
    });
  }, [dealsData, search, selectedWatch, sortBy]);

  const totalDeals = dealsData?.deals.length ?? 0;
  const totalScanned = dealsData?.stats?.total_scanned_last_run ?? 0;
  const avgDiscount = dealsData?.stats?.avg_discount_pct ?? 0;
  const activeWatches = watchlistData?.watches.filter((w) => w.enabled).length ?? 0;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card/60 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Car className="size-6" strokeWidth={1.75} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-normal">شکارچی هوشمند خودرو دیوار</h1>
                <Badge variant="outline" className="hidden sm:inline-flex">
                  <Sparkles className="me-1 size-3" />
                  Divar MCP
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {dealsData?.last_scan_at ? (
                  <>
                    آخرین اسکن: <RelativeTime date={dealsData.last_scan_at} /> (
                    {formatJalali(new Date(dealsData.last_scan_at))})
                  </>
                ) : (
                  "در انتظار اولین اسکن خودکار"
                )}
              </p>
            </div>
          </div>

          <Button variant="outline" size="sm" onClick={() => void loadData()} className="gap-1.5">
            <RefreshCw className="size-3.5" />
            بروزرسانی داده‌ها
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="آگهی‌های شکارشده" value={faNumber(totalDeals)} unit="مورد" />
          <Stat label="بررسی در آخرین اسکن" value={faNumber(totalScanned)} unit="آگهی" />
          <Stat
            label="میانگین اختلاف با بازار"
            value={avgDiscount > 0 ? faPercent(avgDiscount) : "—"}
            delta={avgDiscount !== 0 ? avgDiscount : undefined}
            deltaLabel="نسبت به میانه بازار"
          />
          <Stat label="فیلترهای فعال" value={faNumber(activeWatches)} unit="خودرو" />
        </section>

        <Tabs defaultValue="deals" className="space-y-4">
          <TabsList aria-label="بخش‌های داشبورد">
            <TabsTrigger value="deals" className="gap-1.5">
              <Car className="size-4" />
              شکارهای برتر
            </TabsTrigger>
            <TabsTrigger value="market" className="gap-1.5">
              <BarChart3 className="size-4" />
              تحلیل بازار
            </TabsTrigger>
            <TabsTrigger value="watchlist" className="gap-1.5">
              <Filter className="size-4" />
              تنظیمات فیلتر
            </TabsTrigger>
            <TabsTrigger value="telegram" className="gap-1.5">
              <Send className="size-4" />
              تنظیمات تلگرام
            </TabsTrigger>
          </TabsList>

          <TabsContent value="deals" className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="جست‌وجو در عنوان، محله یا برچسب…"
              />
              <Select
                options={watchOptions}
                value={selectedWatch}
                onChange={(e) => setSelectedWatch(e.target.value)}
              />
              <Select
                options={SORT_OPTIONS}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              />
            </div>

            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-80 w-full rounded-xl" />
                ))}
              </div>
            ) : filteredDeals.length === 0 ? (
              <EmptyState
                title="آگهی‌ای با این فیلتر پیدا نشد"
                description="فیلتر جست‌وجو را تغییر دهید یا منتظر اجرای بعدی ربات در گیت‌هاب بمانید."
                action={
                  <Button variant="outline" size="sm" onClick={() => { setSearch(""); setSelectedWatch("all"); }}>
                    پاک کردن فیلترها
                  </Button>
                }
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredDeals.map((deal) => (
                  <DealCard key={deal.token} deal={deal} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="market" className="space-y-4">
            {!dealsData?.market_snapshots?.length ? (
              <EmptyState
                title="هنوز داده‌ای از قیمت بازار ثبت نشده است"
                description="پس از اولین اجرای موفق اسکریپت پایتون، نمودار میانه و چارک‌های بازار اینجا نمایش داده می‌شود."
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {dealsData.market_snapshots.map((snap) => {
                  const chartData = [
                    { label: "کف بازار", value: snap.min_toman ?? 0 },
                    { label: "چارک اول", value: snap.p25_toman ?? 0 },
                    { label: "میانه بازار", value: snap.median_toman ?? 0 },
                    { label: "چارک سوم", value: snap.p75_toman ?? 0 },
                  ].filter((p) => p.value > 0);

                  return (
                    <Card key={snap.watch_id}>
                      <CardHeader>
                        <div className="flex items-center justify-between gap-2">
                          <CardTitle className="text-base">{snap.watch_name}</CardTitle>
                          <Badge variant="secondary">نمونه: {faNumber(snap.sample_size)} آگهی</Badge>
                        </div>
                        <CardDescription>
                          میانه فعلی:{" "}
                          {snap.median_toman ? `${faNumber(snap.median_toman)} تومان` : "نامشخص"}
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        {chartData.length > 0 ? (
                          <BarChart data={chartData} highlight={2} format={compactFa} height={200} />
                        ) : (
                          <p className="text-xs text-muted-foreground">داده قیمتی کافی برای نمودار موجود نیست.</p>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="watchlist">
            {watchlistData ? (
              <WatchlistBuilder initialData={watchlistData} />
            ) : (
              <Skeleton className="h-96 w-full rounded-xl" />
            )}
          </TabsContent>

          <TabsContent value="telegram">
            <TelegramSetup />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

export default App;
