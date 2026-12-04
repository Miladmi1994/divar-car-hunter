import { useEffect } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { faNumber } from "@/lib/utils";

interface ImageLightboxProps {
  images: string[];
  index: number;
  title: string;
  onClose: () => void;
  onIndexChange: (next: number) => void;
}

export function ImageLightbox({
  images,
  index,
  title,
  onClose,
  onIndexChange,
}: ImageLightboxProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && images.length > 1) {
        onIndexChange((index + 1) % images.length);
      }
      if (e.key === "ArrowRight" && images.length > 1) {
        onIndexChange((index - 1 + images.length) % images.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [images.length, index, onClose, onIndexChange]);

  if (images.length === 0) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="بستن"
        className="fixed end-4 top-4 z-10 flex size-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
      >
        <X className="size-5" />
      </button>

      <div
        className="flex w-full max-w-5xl flex-col items-center gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative flex h-[72vh] w-full items-center justify-center">
          {images.length > 1 && (
            <button
              type="button"
              onClick={() => onIndexChange((index - 1 + images.length) % images.length)}
              aria-label="عکس قبلی"
              className="absolute start-2 top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-md transition hover:bg-black/80"
            >
              <ChevronRight className="size-5" />
            </button>
          )}

          <img
            src={images[index]}
            alt={title}
            referrerPolicy="no-referrer"
            className="max-h-full max-w-full rounded-xl object-contain shadow-2xl"
          />

          {images.length > 1 && (
            <button
              type="button"
              onClick={() => onIndexChange((index + 1) % images.length)}
              aria-label="عکس بعدی"
              className="absolute end-2 top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-md transition hover:bg-black/80"
            >
              <ChevronLeft className="size-5" />
            </button>
          )}
        </div>

        <div className="flex h-8 items-center gap-3 text-xs text-white/85">
          <span className="max-w-md truncate font-medium">{title}</span>
          {images.length > 1 && (
            <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 tabular-nums">
              {faNumber(index + 1)} / {faNumber(images.length)}
            </span>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
