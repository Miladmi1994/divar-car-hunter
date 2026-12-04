import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, MapPin, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface CityPickerProps {
  value: string;
  onChange: (city: string) => void;
  includeAll?: boolean;
  placeholder?: string;
}

const MAJOR_CITIES = [
  "تهران",
  "کرج",
  "مشهد",
  "اصفهان",
  "شیراز",
  "تبریز",
  "قم",
  "اهواز",
  "رشت",
  "ساری",
  "کرمان",
  "یزد",
  "ارومیه",
  "قزوین",
  "زنجان",
  "همدان",
  "بندرعباس",
  "اردبیل",
  "کرمانشاه",
  "گرگان",
  "سمنان",
  "سنندج",
  "خرم‌آباد",
  "اراک",
];

function foldFa(s: string) {
  return s
    .replace(/ي/g, "ی")
    .replace(/ى/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[آأإ]/g, "ا")
    .replace(/[\s‌]+/g, "")
    .toLowerCase();
}

export function CityPicker({
  value,
  onChange,
  includeAll = false,
  placeholder = "انتخاب شهر…",
}: CityPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery("");
    }
  }, [open]);

  const options = useMemo(() => {
    const base = includeAll ? ["همه شهرها", ...MAJOR_CITIES] : MAJOR_CITIES;
    const q = foldFa(query);
    if (!q) return base;
    return base.filter((c) => foldFa(c).includes(q));
  }, [includeAll, query]);

  return (
    <div ref={containerRef} className="relative z-40">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex h-10 w-full items-center justify-between gap-2 rounded-field border border-input bg-field px-3 text-sm text-foreground shadow-field transition-colors whitespace-nowrap",
          "hover:border-foreground/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
        )}
      >
        <span className="flex min-w-0 items-center gap-1.5 truncate">
          <MapPin className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate">{value || placeholder}</span>
        </span>
        <ChevronDown
          className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
        />
      </button>

      {open && (
        <div className="absolute start-0 top-full z-50 mt-1.5 w-full min-w-[220px] overflow-hidden rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-2xl">
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="جست‌وجوی شهر…"
              className="h-9 w-full rounded-lg border border-input bg-background/70 ps-8 pe-7 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute end-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <div className="max-h-56 overflow-y-auto space-y-0.5">
            {options.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">شهری پیدا نشد</p>
            ) : (
              options.map((city) => {
                const selected = city === value;
                return (
                  <button
                    key={city}
                    type="button"
                    onClick={() => {
                      onChange(city);
                      setOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-start text-xs whitespace-nowrap transition-colors",
                      selected ? "bg-primary/15 font-semibold text-foreground" : "hover:bg-accent text-foreground/90",
                    )}
                  >
                    <span>{city}</span>
                    {selected && <Check className="size-3.5 text-brand" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
