import { useCallback, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { imageSrc, imageSrcSet } from "@/lib/images";

export type LightboxPhoto = {
  url: string;
  width?: number | null;
};

type Detail = [label: string, value: string | number | null | undefined];

/**
 * Full-screen viewer for an artwork. Shows the uncropped image (`object-contain`),
 * its details, and supports Escape / arrow keys with a small focus trap.
 */
export function Lightbox({
  open,
  photos,
  index,
  title,
  details,
  onClose,
  onIndex,
}: {
  open: boolean;
  photos: LightboxPhoto[];
  index: number;
  title: string;
  details: Detail[];
  onClose: () => void;
  onIndex: (index: number) => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const photo = photos[index];

  const step = useCallback(
    (direction: number) => {
      if (photos.length < 2) return;
      onIndex((index + direction + photos.length) % photos.length);
    },
    [index, photos.length, onIndex],
  );

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        step(1);
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        step(-1);
        return;
      }
      if (event.key !== "Tab") return;
      // Keep focus inside the viewer while it is open.
      const focusable = panelRef.current?.querySelectorAll<HTMLElement>(
        'button, [href], [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, step, onClose]);

  const shown = details.filter(([, value]) => value);

  return (
    <AnimatePresence>
      {open && photo && (
        <motion.div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={`${title} — artwork viewer`}
          className="fixed inset-0 z-50 flex flex-col bg-[#121212]/97 text-white backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
          <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-8">
            <p className="truncate font-display text-lg font-medium">{title}</p>
            <div className="flex shrink-0 items-center gap-3">
              <p className="text-[11px] uppercase tracking-[0.2em] text-white/50">
                {index + 1} / {photos.length}
              </p>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close viewer"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="relative flex min-h-0 flex-1 items-center justify-center px-3 pb-2 sm:px-16">
            <motion.img
              key={photo.url}
              src={imageSrc(photo.url)}
              srcSet={imageSrcSet(photo.url, photo.width)}
              sizes="100vw"
              alt={title}
              initial={{ opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="max-h-full w-auto max-w-full rounded-md object-contain"
            />
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label="Previous image"
                  className="absolute left-1 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:left-4"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label="Next image"
                  className="absolute right-1 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-4"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}
          </div>

          {shown.length > 0 && (
            <dl className="flex flex-wrap gap-x-8 gap-y-1 px-5 pb-6 pt-2 text-xs sm:px-8">
              {shown.map(([label, value]) => (
                <div key={label} className="flex gap-2">
                  <dt className="uppercase tracking-[0.18em] text-white/45">{label}</dt>
                  <dd className="text-white/80">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
