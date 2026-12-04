import { useState } from "react";
import {
  Car,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  Gauge,
  MapPin,
  MessageCircle,
  Sparkles,
  TrendingDown,
  User,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Price } from "@/components/ui/price";
import { RelativeTime } from "@/components/ui/relative-time";
import { faNumber, faPercent } from "@/lib/utils";
import type { CardDisplayConfig, Deal } from "../types";

interface DealCardProps {
  deal: Deal;
  display: CardDisplayConfig;
  viewed?: boolean;
  onMarkViewed?: (token: string) => void;
  onToggleViewed?: (token: string) => void;
}

export function DealCard({ deal, display, viewed = false, onMarkViewed, onToggleViewed }: DealCardProps) {
  const photos = (deal.images && deal.images.length > 0 ? deal.images : deal.thumbnail ? [deal.thumbnail] : []);
  const [idx, setIdx] = useState(0);
  const [brokenUrls, setBrokenUrls] = useState<Record<string, boolean>>({});

  const currentUrl = photos[idx];
  const canShowImage = Boolean(currentUrl && !brokenUrls[currentUrl]);
  const specEntries = Object.entries(deal.specs ?? {}).slice(0, 6);

  const prevPhoto = (e: React.MouseEvent) => {
    e.preventDefault();
    setIdx((i) => (i - 1 + photos.length) % photos.length);
  };

  const nextPhoto = (e: React.MouseEvent) => {
    e.preventDefault();
    setIdx((i) => (i + 1) % photos.length);
  };

  return (
    <Card className="group flex h-full flex-col overflow-hidden transition-all hover:border-foreground/25 hover:shadow-lg">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
        {canShowImage ? (
          <img
            src={currentUrl}
            alt={deal.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setBrokenUrls((prev) => ({ ...prev, [currentUrl]: true }))}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-secondary/40 text-muted-foreground">
            <Car className="size-10 opacity-40" strokeWidth={1.5} />
          </div>
        )}

        <div className="absolute start-2.5 top-2.5 flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/65 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-md">
            <Sparkles className="size-3 text-brand" />
            امتیاز {faNumber(deal.score)}
          </span>
          {deal.price_dropped && (
            <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/65 px-2.5 py-0.5 text-[11px] font-medium text-amber-300 backdrop-blur-md">
              <TrendingDown className="size-3" />
              کاهش قیمت
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onToggleViewed?.(deal.token)}
          title={viewed ? "مشاهده‌شده (کلیک برای تغییر)" : "علامت‌گذاری به‌عنوان دیده‌شده"}
          className={`absolute end-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium backdrop-blur-md transition ${
            viewed
              ? "border-brand/50 bg-brand/25 text-brand"
              : "border-white/15 bg-black/55 text-white/75 hover:bg-black/75 hover:text-white"
          }`}
        >
          <Eye className="size-3.5" />
          {viewed && <span>دیده‌شده</span>}
        </button>

        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={prevPhoto}
              aria-label="عکس قبلی"
              className="absolute start-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white opacity-90 backdrop-blur-md transition hover:bg-black/80"
            >
              <ChevronRight className="size-4" />
            </button>
            <button
              type="button"
              onClick={nextPhoto}
              aria-label="عکس بعدی"
              className="absolute end-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white opacity-90 backdrop-blur-md transition hover:bg-black/80"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="absolute bottom-2 end-2.5 rounded-full border border-white/15 bg-black/65 px-2 py-0.5 text-[10px] font-medium text-white tabular-nums backdrop-blur-md">
              {faNumber(idx + 1)} / {faNumber(photos.length)}
            </span>
          </>
        )}
      </div>

      <CardHeader className="pb-2">
        <h3 className="line-clamp-2 text-base font-semibold leading-snug text-foreground">
          {deal.title}
        </h3>
        <p className="text-xs text-muted-foreground">{deal.watch_name}</p>
      </CardHeader>

      <CardContent className="flex-1 space-y-3 pt-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {deal.price_toman ? (
            <Price
              amount={deal.price_toman}
              original={
                display.showMarketCompare &&
                deal.market_median_toman &&
                deal.market_median_toman > deal.price_toman
                  ? deal.market_median_toman
                  : undefined
              }
              size="sm"
            />
          ) : (
            <p className="text-base font-bold text-muted-foreground">قیمت توافقی</p>
          )}

          {display.showMarketCompare && deal.discount_pct !== null && deal.discount_pct > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-brand/35 bg-brand/15 px-3 py-1 text-xs font-semibold text-brand shadow-sm">
              {faPercent(deal.discount_pct)} زیر قیمت بازار
            </span>
          )}
        </div>

        {(display.showLocation || display.showMileage || display.showSellerMeta) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
            {display.showLocation && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5" strokeWidth={1.5} />
                {deal.district || deal.city}
              </span>
            )}
            {display.showMileage && deal.mileage_km !== null && (
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Gauge className="size-3.5" strokeWidth={1.5} />
                {faNumber(deal.mileage_km)} کیلومتر
              </span>
            )}
            {display.showSellerMeta && deal.seller_label && (
              <span className="inline-flex items-center gap-1">
                <User className="size-3.5" strokeWidth={1.5} />
                {deal.seller_label}
              </span>
            )}
            {display.showSellerMeta && deal.has_chat && (
              <span className="inline-flex items-center gap-1">
                <MessageCircle className="size-3.5" strokeWidth={1.5} />
                چت فعال
              </span>
            )}
          </div>
        )}

        {display.showSpecs && specEntries.length > 0 && (
          <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-border/70 bg-muted/30 p-2.5 text-[11px]">
            {specEntries.map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-2 truncate">
                <span className="text-muted-foreground">{k}:</span>
                <span className="truncate font-medium text-foreground">{v}</span>
              </div>
            ))}
          </div>
        )}

        {display.showDescription && deal.description && (
          <p className="line-clamp-3 text-xs leading-6 text-muted-foreground">
            {deal.description}
          </p>
        )}

        {display.showFlags && deal.flags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {deal.flags.slice(0, 4).map((flag) => (
              <Badge key={flag} variant="secondary" className="text-[11px] font-normal">
                {flag}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>

      <div className="flex items-center justify-between border-t border-border/60 px-6 py-3">
        <RelativeTime date={deal.found_at} className="text-xs text-muted-foreground" />
        <a
          href={deal.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onMarkViewed?.(deal.token)}
        >
          <Button size="sm" variant="default" className="gap-1.5">
            مشاهده در دیوار
            <ExternalLink className="size-3.5" />
          </Button>
        </a>
      </div>
    </Card>
  );
}
