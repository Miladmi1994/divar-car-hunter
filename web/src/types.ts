export type DealOutcomeType =
  | "bought"
  | "sold_already"
  | "price_high"
  | "condition_issue"
  | "no_answer"
  | "dealer_ad"
  | "other";

export interface DealOutcome {
  type: DealOutcomeType;
  label: string;
  note?: string;
  updatedAt: string;
}

export interface Deal {
  token: string;
  watch_id: string;
  watch_name: string;
  title: string;
  city: string;
  district?: string | null;
  price_toman: number | null;
  price_is_placeholder?: boolean;
  market_median_toman: number | null;
  discount_pct: number | null;
  price_label: string;
  score: number;
  mileage_km: number | null;
  flags: string[];
  price_dropped?: boolean;
  url: string;
  thumbnail?: string | null;
  images?: string[];
  description?: string | null;
  specs?: Record<string, string>;
  seller_label?: string | null;
  has_chat?: boolean;
  found_at: string;
}

export interface CardDisplayConfig {
  showMileage: boolean;
  showLocation: boolean;
  showMarketCompare: boolean;
  showFlags: boolean;
  showDescription: boolean;
  showSpecs: boolean;
  showSellerMeta: boolean;
}

export const DEFAULT_CARD_DISPLAY: CardDisplayConfig = {
  showMileage: true,
  showLocation: true,
  showMarketCompare: true,
  showFlags: true,
  showDescription: true,
  showSpecs: true,
  showSellerMeta: true,
};

export interface MarketSnapshot {
  watch_id: string;
  watch_name: string;
  city: string;
  median_toman: number | null;
  p25_toman: number | null;
  p75_toman: number | null;
  min_toman: number | null;
  max_toman: number | null;
  sample_size: number;
}

export interface DealsPayload {
  last_scan_at: string | null;
  stats: {
    total_scanned_last_run?: number;
    total_deals?: number;
    avg_discount_pct?: number;
  };
  market_snapshots: MarketSnapshot[];
  deals: Deal[];
}

export interface WatchItem {
  id: string;
  name: string;
  enabled: boolean;
  city?: string;
  cities?: string[];
  query?: string;
  min_price_toman?: number;
  max_price_toman?: number;
  max_mileage_km?: number;
  body_type?: string[];
  gearbox?: string;
  chassis_status?: string;
  body_status?: string[];
  seller_type?: "personal" | "shop";
  installment?: boolean;
  only_photo?: boolean;
  pages?: number;
}

export interface WatchlistPayload {
  settings: {
    min_deal_score: number;
    max_details_per_run: number;
    max_deals_stored: number;
    notify_only_priced: boolean;
  };
  watches: WatchItem[];
}
