import { useState } from "react";
import { Car, ExternalLink, Gauge, MapPin, Sparkles, TrendingDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Price } from "@/components/ui/price";
import { RelativeTime } from "@/components/ui/relative-time";
import { faNumber, faPercent } from "@/lib/utils";
import type { Deal } from "../types";

interface DealCardProps {
  deal: Deal;
}

export function DealCard({ deal }: DealCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <Card className="group flex h-full flex-col overflow-hidden transition-all hover:border-foreground/25 hover:shadow-lg">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
        {deal.thumbnail && !imgFailed ? (
          <img
            src={deal.thumbnail}
            alt={deal.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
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
      </div>

      <CardHeader className="pb-2">
        <h3 className="line-clamp-2 text-base font-semibold leading-snug text-foreground">
          {deal.title}
        </h3>
        <p className="text-xs text-muted-foreground">{deal.watch_name}</p>
      </CardHeader>

      <CardContent className="flex-1 space-y-3 pt-0">
        <div className="flex flex-wrap items-start justify-between gap-2">
          {deal.price_toman ? (
            <Price
              amount={deal.price_toman}
              original={
                deal.market_median_toman && deal.market_median_toman > deal.price_toman
                  ? deal.market_median_toman
                  : undefined
              }
              size="sm"
            />
          ) : (
            <p className="text-base font-bold text-muted-foreground">قیمت توافقی</p>
          )}

          {deal.discount_pct !== null && deal.discount_pct > 0 && (
            <Badge variant="outline" className="border-brand/40 bg-brand/10 text-brand">
              {faPercent(deal.discount_pct)} زیر بازار
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" strokeWidth={1.5} />
            {deal.district || deal.city}
          </span>
          {deal.mileage_km !== null && (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Gauge className="size-3.5" strokeWidth={1.5} />
              {faNumber(deal.mileage_km)} کیلومتر
            </span>
          )}
        </div>

        {deal.flags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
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
        <a href={deal.url} target="_blank" rel="noopener noreferrer">
          <Button size="sm" variant="default" className="gap-1.5">
            مشاهده در دیوار
            <ExternalLink className="size-3.5" />
          </Button>
        </a>
      </div>
    </Card>
  );
}
