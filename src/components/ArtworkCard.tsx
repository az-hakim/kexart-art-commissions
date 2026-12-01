import { Link } from "@tanstack/react-router";
import type { ArtworkFull } from "@/lib/site.functions";
import { imageSrc, imageSrcSet } from "@/lib/images";

export function ArtworkCard({
  work,
  className,
  detail,
}: {
  work: ArtworkFull;
  className?: string;
  detail?: boolean;
}) {
  return (
    <Link to="/work/$id" params={{ id: work.id }} className={`group block ${className ?? ""}`}>
      <div className="relative overflow-hidden rounded-lg">
        <img
          src={imageSrc(work.image_url)}
          srcSet={imageSrcSet(work.image_url, work.image_width)}
          sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw"
          alt={`${work.title}${work.medium ? ` — ${work.medium}` : ""}`}
          width={work.image_width || 1024}
          height={work.image_height || 1024}
          loading="lazy"
          decoding="async"
          className="aspect-square w-full bg-secondary object-contain outline-1 -outline-offset-1 outline-black/5 transition-transform duration-500 group-hover:scale-[1.02]"
        />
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
    </Link>
  );
}
