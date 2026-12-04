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
        className="absolute end-4 top-4 flex size-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
      >
        <X className="size-5" />
      </button>

      <div
        className="relative flex max-h-[88vh] max-w-5xl flex-col items-center gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={images[index]}
          alt={title}
          referrerPolicy="no-referrer"
          className="max-h-[78vh] w-auto max-w-full rounded-xl object-contain shadow-2xl"
        />

        <div className="flex items-center gap-4 text-xs text-white/85">
          {images.length > 1 && (
            <button
              type="button"
              onClick={() => onIndexChange((index - 1 + images.length) % images.length)}
              aria-label="عکس قبلی"
              className="flex size-10 items-center justify-center rounded-full border border-white/15 bg-white/10 transition hover:bg-white/20"
            >
              <ChevronRight className="size-5" />
            </button>
          )}
          <span className="max-w-md truncate font-medium">{title}</span>
          {images.length > 1 && (
            <span className="rounded-full bg-white/10 px-2.5 py-1 tabular-nums">
              {faNumber(index + 1)} / {faNumber(images.length)}
            </span>
          )}
          {images.length > 1 && (
            <button
              type="button"
              onClick={() => onIndexChange((index + 1) % images.length)}
              aria-label="عکس بعدی"
              className="flex size-10 items-center justify-center rounded-full border border-white/15 bg-white/10 transition hover:bg-white/20"
            >
              <ChevronLeft className="size-5" />
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
