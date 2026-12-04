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
  const isBargain = (deal.discount_pct ?? 0) >= 7;
  const scoreVariant = deal.score >= 75 ? "success" : deal.score >= 60 ? "default" : "secondary";

  return (
    <Card className="flex h-full flex-col overflow-hidden transition-colors hover:border-foreground/25">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
        {deal.thumbnail ? (
          <img
            src={deal.thumbnail}
            alt={deal.title}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
            <Car className="size-10 opacity-40" strokeWidth={1.5} />
          </div>
        )}

        <div className="absolute start-3 top-3 flex flex-wrap gap-1.5">
          <Badge variant={scoreVariant} className="gap-1 shadow-sm">
            <Sparkles className="size-3" />
            امتیاز {faNumber(deal.score)}
          </Badge>
          {deal.price_dropped && (
            <Badge variant="warning" className="gap-1 shadow-sm">
              <TrendingDown className="size-3" />
              کاهش قیمت
            </Badge>
          )}
        </div>

        {deal.discount_pct !== null && deal.discount_pct > 0 && (
          <div className="absolute end-3 top-3">
            <Badge variant={isBargain ? "success" : "secondary"} className="shadow-sm">
              {faPercent(deal.discount_pct)} زیر بازار
            </Badge>
          </div>
        )}
      </div>

      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 text-base font-semibold leading-snug text-foreground">
            {deal.title}
          </h3>
        </div>
        <p className="text-xs text-muted-foreground">{deal.watch_name}</p>
      </CardHeader>

      <CardContent className="flex-1 space-y-3 pt-0">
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
              <Badge key={flag} variant="outline" className="text-[11px] font-normal">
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
