import { useState } from "react";
import { Link } from "@tanstack/react-router";
import type { ArtworkFull } from "@/lib/site.functions";
import { imageSrc, imageSrcSet } from "@/lib/images";

/** How a work is offered to collectors: available, sold, or not for sale at all. */
export function availabilityLabel(work: Pick<ArtworkFull, "sold" | "for_sale">) {
  return work.sold ? "Sold" : work.for_sale ? "Available" : "Private Collection";
}

export function ArtworkCard({
  work,
  className,
  detail,
  meta,
}: {
  work: ArtworkFull;
  className?: string;
  detail?: boolean;
  /** Show medium, dimensions, and availability below the title (home page). */
  meta?: boolean;
}) {
  // Artwork stays uncropped inside a square frame; it fades in from a soft blur
  // once decoded so a slow connection shows a placeholder instead of a pop-in.
  const [loaded, setLoaded] = useState(false);

  return (
    <Link to="/work/$id" params={{ id: work.id }} className={`group block ${className ?? ""}`}>
      <div className="relative overflow-hidden rounded-lg bg-secondary">
        <img
          src={imageSrc(work.image_url)}
          srcSet={imageSrcSet(work.image_url, work.image_width)}
          sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw"
          alt={`${work.title}${work.medium ? ` — ${work.medium}` : ""}`}
          width={work.image_width || 1024}
          height={work.image_height || 1024}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          className={`aspect-square w-full bg-secondary object-contain outline-1 -outline-offset-1 outline-black/5 transition-all duration-700 ease-out ${
            loaded
              ? "scale-100 opacity-100 blur-0 group-hover:scale-[1.03]"
              : "scale-[1.04] opacity-0 blur-md"
          }`}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/55 via-black/10 to-transparent p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        >
          <p className="font-display text-base font-medium text-white">{work.title}</p>
          {meta && (
            <span className="mt-1 inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.2em] text-white/80">
              View Details
              <span aria-hidden="true">→</span>
            </span>
          )}
        </div>
        {work.sold ? (
          <span className="absolute left-3 top-3 rounded-full bg-background/90 px-3 py-1 text-[10px] uppercase tracking-wider text-foreground">
            Sold
          </span>
        ) : work.for_sale ? (
          <span className="absolute left-3 top-3 rounded-full bg-accent px-3 py-1 text-[10px] uppercase tracking-wider text-accent-foreground">
            Available
          </span>
        ) : null}
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-3">
        <p className="font-display text-lg">{work.title}</p>
        {work.for_sale && !work.sold && work.price && (
          <p className="text-sm text-muted-foreground">{work.price}</p>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {[work.category, detail ? work.medium : null, work.year].filter(Boolean).join(" · ")}
      </p>
      {meta && (work.medium || work.dimensions) && (
        <p className="mt-1 text-xs text-muted-foreground">
          {[work.medium, work.dimensions].filter(Boolean).join(" · ")}
        </p>
      )}
      {meta && (
        <p className="mt-1.5 flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full ${
              work.sold ? "bg-foreground/30" : work.for_sale ? "bg-accent" : "bg-foreground/20"
            }`}
          />
          {availabilityLabel(work)}
        </p>
      )}
    </Link>
  );
}
