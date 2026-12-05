import { useEffect, useMemo, useState } from "react";
import { BarChart3, Car, CheckCircle2, EyeOff, Filter, RefreshCw, Send, Settings2, SlidersHorizontal, Sparkles, Star, Trash2 } from "lucide-react";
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
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatJalali } from "@/lib/jalali";
import { faNumber, faPercent } from "@/lib/utils";
import { CityPicker } from "./components/CityPicker";
import { DealCard } from "./components/DealCard";
import { DealOutcomeDialog } from "./components/DealOutcomeDialog";
import { TelegramSetup } from "./components/TelegramSetup";
import { WatchlistBuilder } from "./components/WatchlistBuilder";
import {
  DEFAULT_CARD_DISPLAY,
  type CardDisplayConfig,
  type Deal,
  type DealOutcome,
  type DealsPayload,
  type WatchlistPayload,
} from "./types";

const DISPLAY_STORAGE_KEY = "divar_hunter_card_display";
const VIEWED_STORAGE_KEY = "divar_hunter_viewed_tokens";
const STARRED_STORAGE_KEY = "divar_hunter_starred_tokens";
const OUTCOMES_STORAGE_KEY = "divar_hunter_outcomes";

function loadJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return { ...fallback, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return fallback;
}

const SORT_OPTIONS = [
  { value: "score", label: "بالاترین امتیاز" },
  { value: "discount", label: "بیشترین تخفیف از بازار" },
  { value: "cheapest", label: "ارزان‌ترین قیمت" },
  { value: "mileage", label: "کم‌کارکردترین" },
  { value: "newest", label: "جدیدترین" },
];

const PRICE_RANGE_OPTIONS = [
  { value: "all", label: "همه قیمت‌ها" },
  { value: "under1b", label: "زیر ۱ میلیارد" },
  { value: "1b-2b", label: "۱ تا ۲ میلیارد" },
  { value: "2b-3.5b", label: "۲ تا ۳.۵ میلیارد" },
  { value: "over3.5b", label: "بالای ۳.۵ میلیارد" },
];

const MIN_SCORE_OPTIONS = [
  { value: "0", label: "همه امتیازها" },
  { value: "60", label: "امتیاز ۶۰ به بالا" },
  { value: "70", label: "امتیاز ۷۰ به بالا" },
  { value: "80", label: "شکار عالی (۸۰+)" },
];

const TIME_RANGE_OPTIONS = [
  { value: "all", label: "همه زمان‌ها" },
  { value: "today", label: "امروز (۲۴ ساعت اخیر)" },
  { value: "3d", label: "۳ روز اخیر" },
  { value: "7d", label: "۷ روز اخیر" },
];

const CITY_SLUG_TO_FA: Record<string, string> = {
  tehran: "تهران",
  karaj: "کرج",
  mashhad: "مشهد",
  isfahan: "اصفهان",
  shiraz: "شیراز",
  tabriz: "تبریز",
};

const DISPLAY_FEATURE_LABELS: { key: keyof CardDisplayConfig; label: string }[] = [
  { key: "showMarketCompare", label: "مقایسه و کپسول زیر قیمت بازار" },
  { key: "showMileage", label: "کارکرد خودرو" },
  { key: "showLocation", label: "شهر و محله" },
  { key: "showSpecs", label: "مشخصات فنی (سال، رنگ، شاسی...)" },
  { key: "showDescription", label: "توضیحات فروشنده" },
  { key: "showFlags", label: "برچسب‌های هوشمند" },
  { key: "showSellerMeta", label: "نوع فروشنده و وضعیت چت" },
];

export function App() {
  const [dealsData, setDealsData] = useState<DealsPayload | null>(null);
  const [watchlistData, setWatchlistData] = useState<WatchlistPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedWatch, setSelectedWatch] = useState("all");
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [timeRange, setTimeRange] = useState("all");
  const [priceRange, setPriceRange] = useState("all");
  const [minScore, setMinScore] = useState("0");
  const [sortBy, setSortBy] = useState("score");
  const [onlyBelowMarket, setOnlyBelowMarket] = useState(false);
  const [onlyPersonal, setOnlyPersonal] = useState(false);
  const [hideInstallment, setHideInstallment] = useState(true);
  const [hideViewed, setHideViewed] = useState(false);
  const [hideRejected, setHideRejected] = useState(true);
  const [showCardSettings, setShowCardSettings] = useState(false);
  const [outcomeTargetDeal, setOutcomeTargetDeal] = useState<Deal | null>(null);
  const [crmFilter, setCrmFilter] = useState<"starred" | "bought" | "rejected">("starred");

  const [cardDisplay, setCardDisplay] = useState<CardDisplayConfig>(() =>
    loadJsonStorage(DISPLAY_STORAGE_KEY, DEFAULT_CARD_DISPLAY),
  );
  const [viewedTokens, setViewedTokens] = useState<Record<string, boolean>>(() =>
    loadJsonStorage<Record<string, boolean>>(VIEWED_STORAGE_KEY, {}),
  );
  const [starredTokens, setStarredTokens] = useState<Record<string, boolean>>(() =>
    loadJsonStorage<Record<string, boolean>>(STARRED_STORAGE_KEY, {}),
  );
  const [outcomes, setOutcomes] = useState<Record<string, DealOutcome>>(() =>
    loadJsonStorage<Record<string, DealOutcome>>(OUTCOMES_STORAGE_KEY, {}),
  );

  const toggleDisplayFeature = (key: keyof CardDisplayConfig) => {
    setCardDisplay((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem(DISPLAY_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const markViewed = (token: string) => {
    setViewedTokens((prev) => {
      if (prev[token]) return prev;
      const next = { ...prev, [token]: true };
      localStorage.setItem(VIEWED_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const toggleViewed = (token: string) => {
    setViewedTokens((prev) => {
      const next = { ...prev, [token]: !prev[token] };
      if (!next[token]) delete next[token];
      localStorage.setItem(VIEWED_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const toggleStar = (deal: Deal) => {
    if (starredTokens[deal.token]) {
      setOutcomeTargetDeal(deal);
      return;
    }
    setStarredTokens((prev) => {
      const next = { ...prev, [deal.token]: true };
      localStorage.setItem(STARRED_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const unstarOnly = (token: string) => {
    setStarredTokens((prev) => {
      const next = { ...prev };
      delete next[token];
      localStorage.setItem(STARRED_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
    setOutcomeTargetDeal(null);
  };

  const recordOutcome = (deal: Deal, outcome: DealOutcome) => {
    setOutcomes((prev) => {
      const next = { ...prev, [deal.token]: outcome };
      localStorage.setItem(OUTCOMES_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
    setStarredTokens((prev) => {
      const next = { ...prev };
      delete next[deal.token];
      localStorage.setItem(STARRED_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
    setOutcomeTargetDeal(null);
  };

  const clearOutcome = (token: string) => {
    setOutcomes((prev) => {
      const next = { ...prev };
      delete next[token];
      localStorage.setItem(OUTCOMES_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const clearAllRejected = () => {
    setOutcomes((prev) => {
      const next: Record<string, DealOutcome> = {};
      for (const [k, v] of Object.entries(prev)) {
        if (v.type === "bought") next[k] = v;
      }
      localStorage.setItem(OUTCOMES_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const fetchJsonWithFallback = async <T,>(path: string): Promise<T | null> => {
    const base = import.meta.env.BASE_URL || "/";
    const cacheBust = `t=${Date.now()}`;
    const candidates = import.meta.env.PROD
      ? [
          `https://raw.githubusercontent.com/Miladmi1994/divar-car-hunter/main/${path}?${cacheBust}`,
          `${base}${path}?${cacheBust}`,
        ]
      : [`${base}${path}?${cacheBust}`];

    for (const url of candidates) {
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (res.ok) return (await res.json()) as T;
      } catch {
        // try next source
      }
    }
    return null;
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [deals, watch] = await Promise.all([
        fetchJsonWithFallback<DealsPayload>("data/deals.json"),
        fetchJsonWithFallback<WatchlistPayload>("data/watchlist.json"),
      ]);
      if (deals) setDealsData(deals);
      if (watch) setWatchlistData(watch);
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
    return [...base, ...watchlistData.watches.map((w) => ({ value: w.id, label: w.name }))];
  }, [watchlistData]);

  const filteredDeals = useMemo(() => {
    const list = dealsData?.deals ?? [];
    const q = search.trim().toLowerCase();
    const minScoreNum = Number(minScore);

    const filtered = list.filter((d) => {
      if (selectedWatch !== "all" && d.watch_id !== selectedWatch) return false;
      if (selectedCities.length > 0) {
        const dealCityFa = CITY_SLUG_TO_FA[d.city] ?? d.city;
        if (!selectedCities.includes(dealCityFa) && !selectedCities.includes(d.city)) return false;
      }
      if (timeRange !== "all" && d.found_at) {
        const ageMs = Date.now() - new Date(d.found_at).getTime();
        const maxAgeMs =
          timeRange === "today"
            ? 86_400_000
            : timeRange === "3d"
              ? 3 * 86_400_000
              : 7 * 86_400_000;
        if (ageMs > maxAgeMs) return false;
      }
      if (hideViewed && viewedTokens[d.token]) return false;
      if (hideRejected && outcomes[d.token] && outcomes[d.token].type !== "bought") return false;
      if (d.score < minScoreNum) return false;
      if (onlyBelowMarket && (d.discount_pct === null || d.discount_pct <= 0)) return false;
      if (onlyPersonal && !d.flags.includes("فروشنده شخصی")) return false;
      if (
        hideInstallment &&
        (d.title.includes("اقساط") ||
          d.title.includes("تسهیلات") ||
          d.flags.some((f) => f.includes("اقساط")))
      ) {
        return false;
      }

      if (priceRange !== "all" && d.price_toman !== null) {
        const p = d.price_toman;
        if (priceRange === "under1b" && p >= 1_000_000_000) return false;
        if (priceRange === "1b-2b" && (p < 1_000_000_000 || p > 2_000_000_000)) return false;
        if (priceRange === "2b-3.5b" && (p < 2_000_000_000 || p > 3_500_000_000)) return false;
        if (priceRange === "over3.5b" && p <= 3_500_000_000) return false;
      }

      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        (d.district ?? "").toLowerCase().includes(q) ||
        (d.description ?? "").toLowerCase().includes(q) ||
        d.flags.some((f) => f.toLowerCase().includes(q))
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "discount") return (b.discount_pct ?? -999) - (a.discount_pct ?? -999);
      if (sortBy === "cheapest") return (a.price_toman ?? 1e15) - (b.price_toman ?? 1e15);
      if (sortBy === "mileage") return (a.mileage_km ?? 1e9) - (b.mileage_km ?? 1e9);
      if (sortBy === "newest") return (b.found_at || "").localeCompare(a.found_at || "");
      return b.score - a.score;
    });
  }, [
    dealsData,
    search,
    selectedWatch,
    selectedCities,
    timeRange,
    priceRange,
    minScore,
    sortBy,
    onlyBelowMarket,
    onlyPersonal,
    hideInstallment,
    hideViewed,
    hideRejected,
    viewedTokens,
    outcomes,
  ]);

  const starredDeals = useMemo(
    () => (dealsData?.deals ?? []).filter((d) => starredTokens[d.token]),
    [dealsData, starredTokens],
  );
  const boughtDeals = useMemo(
    () => (dealsData?.deals ?? []).filter((d) => outcomes[d.token]?.type === "bought"),
    [dealsData, outcomes],
  );
  const rejectedDeals = useMemo(
    () =>
      (dealsData?.deals ?? []).filter(
        (d) => outcomes[d.token] && outcomes[d.token].type !== "bought",
      ),
    [dealsData, outcomes],
  );

  const totalDeals = dealsData?.deals.length ?? 0;
  const totalScanned = dealsData?.stats?.total_scanned_last_run ?? 0;
  const avgDiscount = dealsData?.stats?.avg_discount_pct ?? 0;
  const activeWatches = watchlistData?.watches.filter((w) => w.enabled).length ?? 0;

  const resetFilters = () => {
    setSearch("");
    setSelectedWatch("all");
    setSelectedCities([]);
    setTimeRange("all");
    setPriceRange("all");
    setMinScore("0");
    setOnlyBelowMarket(false);
    setOnlyPersonal(false);
    setHideInstallment(true);
    setHideViewed(false);
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border/80 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-brand/30 bg-brand/15 text-brand shadow-sm sm:size-11">
              <Car className="size-5 sm:size-6" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-bold sm:text-lg">شکارچی هوشمند خودرو دیوار</h1>
                <Badge variant="outline" className="hidden shrink-0 border-brand/30 text-brand sm:inline-flex">
                  <Sparkles className="me-1 size-3" />
                  Divar MCP
                </Badge>
              </div>
              <p className="truncate text-xs text-muted-foreground">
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

          <Button
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => void loadData()}
            className="shrink-0 gap-1.5 whitespace-nowrap"
          >
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">{loading ? "در حال بروزرسانی..." : "بروزرسانی"}</span>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-3 py-4 sm:px-4 sm:py-6">
        <section className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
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
          <TabsList aria-label="بخش‌های داشبورد" className="inline-flex h-auto max-w-full flex-wrap gap-1">
            <TabsTrigger value="deals" className="gap-1.5 px-2.5 py-1.5 text-xs whitespace-nowrap sm:px-3 sm:text-sm">
              <Car className="size-3.5 shrink-0 sm:size-4" />
              شکارهای برتر ({faNumber(filteredDeals.length)})
            </TabsTrigger>
            <TabsTrigger value="crm" className="gap-1.5 px-2.5 py-1.5 text-xs whitespace-nowrap sm:px-3 sm:text-sm">
              <Star className="size-3.5 shrink-0 text-brand sm:size-4" />
              لیست تماس ({faNumber(starredDeals.length)})
            </TabsTrigger>
            <TabsTrigger value="market" className="gap-1.5 px-2.5 py-1.5 text-xs whitespace-nowrap sm:px-3 sm:text-sm">
              <BarChart3 className="size-3.5 shrink-0 sm:size-4" />
              تحلیل بازار
            </TabsTrigger>
            <TabsTrigger value="watchlist" className="gap-1.5 px-2.5 py-1.5 text-xs whitespace-nowrap sm:px-3 sm:text-sm">
              <Filter className="size-3.5 shrink-0 sm:size-4" />
              تنظیمات فیلتر
            </TabsTrigger>
            <TabsTrigger value="telegram" className="gap-1.5 px-2.5 py-1.5 text-xs whitespace-nowrap sm:px-3 sm:text-sm">
              <Send className="size-3.5 shrink-0 sm:size-4" />
              تلگرام
            </TabsTrigger>
          </TabsList>

          <TabsContent value="deals" className="space-y-4">
            <Card className="relative z-30 overflow-visible border-border/80 bg-card/70">
              <CardContent className="space-y-4 overflow-visible pt-5">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                  <div className="md:col-span-4">
                    <SearchInput
                      value={search}
                      onChange={setSearch}
                      placeholder="جست‌وجو در عنوان، محله یا توضیحات…"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <CityPicker
                      multiple
                      values={selectedCities}
                      onChangeMultiple={setSelectedCities}
                      placeholder="همه شهرها"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Select
                      options={watchOptions}
                      value={selectedWatch}
                      onChange={(e) => setSelectedWatch(e.target.value)}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Select
                      options={PRICE_RANGE_OPTIONS}
                      value={priceRange}
                      onChange={(e) => setPriceRange(e.target.value)}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Select
                      options={SORT_OPTIONS}
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border/60 pt-3">
                  <div className="flex flex-wrap items-center gap-5">
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                      <Switch checked={onlyBelowMarket} onCheckedChange={setOnlyBelowMarket} />
                      فقط زیر قیمت بازار
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                      <Switch checked={onlyPersonal} onCheckedChange={setOnlyPersonal} />
                      فقط فروشنده شخصی
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                      <Switch checked={hideInstallment} onCheckedChange={setHideInstallment} />
                      حذف آگهی‌های اقساطی
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium whitespace-nowrap text-foreground">
                      <Switch checked={hideViewed} onCheckedChange={setHideViewed} />
                      <EyeOff className="size-3.5 text-muted-foreground" />
                      مخفی کردن دیده‌شده‌ها
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium whitespace-nowrap text-foreground">
                      <Switch checked={hideRejected} onCheckedChange={setHideRejected} />
                      مخفی کردن ردشده‌ها
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <SlidersHorizontal className="size-3.5 text-muted-foreground" />
                    <Select
                      className="h-8 text-xs"
                      options={TIME_RANGE_OPTIONS}
                      value={timeRange}
                      onChange={(e) => setTimeRange(e.target.value)}
                    />
                    <Select
                      className="h-8 text-xs"
                      options={MIN_SCORE_OPTIONS}
                      value={minScore}
                      onChange={(e) => setMinScore(e.target.value)}
                    />
                    <Button
                      type="button"
                      variant={showCardSettings ? "default" : "outline"}
                      size="sm"
                      onClick={() => setShowCardSettings((s) => !s)}
                      className="h-8 gap-1.5 text-xs"
                    >
                      <Settings2 className="size-3.5" />
                      تنظیمات کارت
                    </Button>
                  </div>
                </div>

                {showCardSettings && (
                  <div className="rounded-xl border border-border bg-background/60 p-4">
                    <p className="mb-3 text-xs font-semibold text-foreground">
                      انتخاب کنید کدام ویژگی‌ها روی کارت آگهی‌ها نمایش داده شوند:
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {DISPLAY_FEATURE_LABELS.map(({ key, label }) => (
                        <label
                          key={key}
                          className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-border/60 bg-card/60 px-3 py-2 text-xs"
                        >
                          <span>{label}</span>
                          <Switch
                            checked={cardDisplay[key]}
                            onCheckedChange={() => toggleDisplayFeature(key)}
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-80 w-full rounded-xl" />
                ))}
              </div>
            ) : filteredDeals.length === 0 ? (
              <EmptyState
                title="آگهی‌ای با این فیلترها پیدا نشد"
                description="فیلترهای قیمت، امتیاز یا جست‌وجو را تغییر دهید یا بازنشانی کنید."
                action={
                  <Button variant="outline" size="sm" onClick={resetFilters}>
                    پاک کردن همه فیلترها
                  </Button>
                }
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredDeals.map((deal) => (
                  <DealCard
                    key={deal.token}
                    deal={deal}
                    display={cardDisplay}
                    viewed={Boolean(viewedTokens[deal.token])}
                    starred={Boolean(starredTokens[deal.token])}
                    outcome={outcomes[deal.token]}
                    onMarkViewed={markViewed}
                    onToggleViewed={toggleViewed}
                    onToggleStar={toggleStar}
                    onClearOutcome={clearOutcome}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="crm" className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCrmFilter("starred")}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition ${
                  crmFilter === "starred"
                    ? "border-brand/50 bg-brand/15 text-brand"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                <Star className="size-3.5" />
                در صف تماس ({faNumber(starredDeals.length)})
              </button>
              <button
                type="button"
                onClick={() => setCrmFilter("bought")}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition ${
                  crmFilter === "bought"
                    ? "border-brand/50 bg-brand/15 text-brand"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                <CheckCircle2 className="size-3.5" />
                خریداری‌شده ({faNumber(boughtDeals.length)})
              </button>
              <button
                type="button"
                onClick={() => setCrmFilter("rejected")}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition ${
                  crmFilter === "rejected"
                    ? "border-destructive/50 bg-destructive/15 text-destructive"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                ردشده ({faNumber(rejectedDeals.length)})
              </button>

              {crmFilter === "rejected" && rejectedDeals.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={clearAllRejected}
                  className="ms-auto h-8 gap-1.5 border-destructive/40 text-xs text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="size-3.5" />
                  پاکسازی لیست ردشده‌ها
                </Button>
              )}
            </div>

            {(() => {
              const crmList =
                crmFilter === "starred"
                  ? starredDeals
                  : crmFilter === "bought"
                    ? boughtDeals
                    : rejectedDeals;
              if (crmList.length === 0) {
                return (
                  <EmptyState
                    title={
                      crmFilter === "starred"
                        ? "هنوز خودرویی ستاره‌دار نشده است"
                        : crmFilter === "bought"
                          ? "هنوز معامله خریدی ثبت نشده است"
                          : "هیچ آگهی ردشده‌ای ثبت نشده است"
                    }
                    description="روی کارت هر آگهی می‌توانید با آیکون ستاره آن را به صف تماس اضافه کنید یا نتیجه تماس را ثبت کنید."
                  />
                );
              }
              return (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {crmList.map((deal) => (
                    <DealCard
                      key={deal.token}
                      deal={deal}
                      display={cardDisplay}
                      viewed={Boolean(viewedTokens[deal.token])}
                      outcome={outcomes[deal.token]}
                      onMarkViewed={markViewed}
                      onToggleViewed={toggleViewed}
                      onRequestOutcome={crmFilter === "starred" ? setOutcomeTargetDeal : undefined}
                      onClearOutcome={clearOutcome}
                    />
                  ))}
                </div>
              );
            })()}
          </TabsContent>

          <TabsContent value="market" className="space-y-4">
            {!dealsData?.market_snapshots?.length ? (
              <EmptyState
                title="هنوز داده‌ای از قیمت بازار ثبت نشده است"
                description="پس از اولین اجرای موفق اسکریپت پایتون، نمودار میانه و چارک‌های بازار اینجا نمایش داده می‌شود."
              />
            ) : (
              <div className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  {dealsData.market_snapshots.map((snap) => {
                    const chartData = [
                      { label: "کف بازار", value: snap.min_toman ?? 0 },
                      { label: "چارک اول", value: snap.p25_toman ?? 0 },
                      { label: "میانه بازار", value: snap.median_toman ?? 0 },
                      { label: "چارک سوم", value: snap.p75_toman ?? 0 },
                    ].filter((p) => p.value > 0);

                    const watchDeals = (dealsData.deals ?? []).filter((d) => d.watch_id === snap.watch_id);
                    const belowMedianCount = watchDeals.filter((d) => (d.discount_pct ?? 0) > 0).length;

                    return (
                      <Card key={snap.watch_id}>
                        <CardHeader>
                          <div className="flex items-center justify-between gap-2">
                            <CardTitle className="text-base">{snap.watch_name}</CardTitle>
                            <Badge variant="secondary">نمونه: {faNumber(snap.sample_size)} آگهی</Badge>
                          </div>
                          <CardDescription>
                            میانه فعلی:{" "}
                            {snap.median_toman ? `${faNumber(snap.median_toman)} تومان` : "نامشخص"} ·{" "}
                            {faNumber(belowMedianCount)} مورد زیر میانه بازار
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {chartData.length > 0 ? (
                            <BarChart data={chartData} highlight={2} format={compactFa} height={200} />
                          ) : (
                            <p className="text-xs text-muted-foreground">داده قیمتی کافی برای نمودار موجود نیست.</p>
                          )}

                          <div className="grid grid-cols-3 gap-2 rounded-lg border border-border/70 bg-muted/30 p-3 text-center text-xs">
                            <div>
                              <p className="text-[11px] text-muted-foreground">کف بازار</p>
                              <p className="mt-0.5 font-semibold tabular-nums">
                                {snap.min_toman ? compactFa(snap.min_toman) : "—"}
                              </p>
                            </div>
                            <div>
                              <p className="text-[11px] text-brand">محدوده شکار (چارک ۱)</p>
                              <p className="mt-0.5 font-semibold tabular-nums text-brand">
                                {snap.p25_toman ? compactFa(snap.p25_toman) : "—"}
                              </p>
                            </div>
                            <div>
                              <p className="text-[11px] text-muted-foreground">سقف بازار</p>
                              <p className="mt-0.5 font-semibold tabular-nums">
                                {snap.max_toman ? compactFa(snap.max_toman) : "—"}
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">توزیع امتیاز شکارها</CardTitle>
                      <CardDescription>تعداد آگهی‌ها در هر بازه امتیاز معامله</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <BarChart
                        data={[
                          { label: "۵۵ تا ۶۵", value: (dealsData.deals ?? []).filter((d) => d.score >= 55 && d.score < 65).length },
                          { label: "۶۵ تا ۷۵", value: (dealsData.deals ?? []).filter((d) => d.score >= 65 && d.score < 75).length },
                          { label: "۷۵ تا ۸۵", value: (dealsData.deals ?? []).filter((d) => d.score >= 75 && d.score < 85).length },
                          { label: "۸۵ به بالا", value: (dealsData.deals ?? []).filter((d) => d.score >= 85).length },
                        ]}
                        highlight={3}
                        format={(n) => `${faNumber(n)} مورد`}
                        height={180}
                      />
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">محله‌های پرتخفیف</CardTitle>
                      <CardDescription>تعداد آگهی‌های زیر قیمت بازار به تفکیک محله</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {(() => {
                        const byDistrict: Record<string, number> = {};
                        for (const d of dealsData.deals ?? []) {
                          if ((d.discount_pct ?? 0) > 0 && d.district) {
                            byDistrict[d.district] = (byDistrict[d.district] ?? 0) + 1;
                          }
                        }
                        const topDistricts = Object.entries(byDistrict)
                          .sort((a, b) => b[1] - a[1])
                          .slice(0, 5)
                          .map(([label, value]) => ({ label, value }));

                        return topDistricts.length > 0 ? (
                          <BarChart data={topDistricts} highlight={0} format={(n) => `${faNumber(n)}`} height={180} />
                        ) : (
                          <p className="text-xs text-muted-foreground">هنوز داده محله‌ای کافی ثبت نشده است.</p>
                        );
                      })()}
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="watchlist">
            {watchlistData ? (
              <WatchlistBuilder initialData={watchlistData} onChange={setWatchlistData} />
            ) : (
              <Skeleton className="h-96 w-full rounded-xl" />
            )}
          </TabsContent>

          <TabsContent value="telegram">
            <TelegramSetup />
          </TabsContent>
        </Tabs>
      </main>

      {outcomeTargetDeal && (
        <DealOutcomeDialog
          title={outcomeTargetDeal.title}
          isStarred={Boolean(starredTokens[outcomeTargetDeal.token])}
          onSelect={(outcome) => recordOutcome(outcomeTargetDeal, outcome)}
          onJustUnstar={() => unstarOnly(outcomeTargetDeal.token)}
          onClose={() => setOutcomeTargetDeal(null)}
        />
      )}
    </div>
  );
}

export default App;
