import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, PhoneOff, ShieldAlert, Tag, Trash2, Wrench, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { DealOutcome, DealOutcomeType } from "../types";

export const OUTCOME_REASONS: {
  type: DealOutcomeType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  isBought?: boolean;
}[] = [
  { type: "bought", label: "خریداری شد (معامله انجام شد)", icon: CheckCircle2, isBought: true },
  { type: "sold_already", label: "فروخته شده بود", icon: Tag },
  { type: "price_high", label: "قیمت بالا / فروشنده راه نیامد", icon: Tag },
  { type: "condition_issue", label: "ایراد فنی یا رنگ/شاسی", icon: Wrench },
  { type: "no_answer", label: "پاسخگو نبود / خاموش", icon: PhoneOff },
  { type: "dealer_ad", label: "نمایشگاهی / دلال بود", icon: ShieldAlert },
];

interface DealOutcomeDialogProps {
  title: string;
  isStarred: boolean;
  onSelect: (outcome: DealOutcome) => void;
  onJustUnstar?: () => void;
  onClose: () => void;
}

export function DealOutcomeDialog({
  title,
  isStarred,
  onSelect,
  onJustUnstar,
  onClose,
}: DealOutcomeDialogProps) {
  const [note, setNote] = useState("");
  const [customReason, setCustomReason] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submitReason = (type: DealOutcomeType, label: string) => {
    onSelect({
      type,
      label,
      note: note.trim() || undefined,
      updatedAt: new Date().toISOString(),
    });
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-md rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-bold">ثبت نتیجه تماس / حذف از لیست</h3>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-2">
          {OUTCOME_REASONS.map((r) => {
            const Icon = r.icon;
            return (
              <button
                key={r.type}
                type="button"
                onClick={() => submitReason(r.type, r.label)}
                className={`flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-start text-xs font-medium transition ${
                  r.isBought
                    ? "border-brand/40 bg-brand/15 text-brand hover:bg-brand/25"
                    : "border-border bg-background/60 text-foreground hover:border-foreground/30 hover:bg-accent"
                }`}
              >
                <Icon className="size-4 shrink-0" />
                <span>{r.label}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 space-y-2 border-t border-border/60 pt-3">
          <Input
            placeholder="یادداشت یا دلیل دلخواه (اختیاری)…"
            value={customReason}
            onChange={(e) => {
              setCustomReason(e.target.value);
              setNote(e.target.value);
            }}
            className="h-9 text-xs"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            {customReason.trim() ? (
              <Button
                type="button"
                size="sm"
                onClick={() => submitReason("other", customReason.trim())}
                className="gap-1.5 text-xs"
              >
                <Trash2 className="size-3.5" />
                ثبت دلیل و حذف
              </Button>
            ) : (
              <span />
            )}

            {isStarred && onJustUnstar && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onJustUnstar}
                className="text-xs text-muted-foreground"
              >
                فقط برداشتن ستاره
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
