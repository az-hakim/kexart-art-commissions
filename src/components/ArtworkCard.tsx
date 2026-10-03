import type { Artwork } from "@/lib/site.functions";
import { imageSrc } from "@/lib/images";

export function ArtworkCard({ work, className, detail }: { work: Artwork; className?: string; detail?: boolean }) {
  return (
    <div className={className}>
      <div className="relative">
        <img
          src={imageSrc(work.image_url)}
          alt={`${work.title}${work.medium ? ` — ${work.medium}` : ""}`}
          width={1024}
          height={1024}
          loading="lazy"
          className="aspect-square w-full rounded-lg bg-secondary object-cover outline-1 -outline-offset-1 outline-black/5"
        />
        {work.sold && (
          <span className="absolute left-3 top-3 rounded-full bg-background/90 px-3 py-1 text-[10px] uppercase tracking-wider text-foreground">
            Sold
          </span>
        )}
      </div>
      <p className="mt-3 font-display text-lg">{work.title}</p>
      <p className="text-xs text-muted-foreground">
        {[work.category, detail ? work.medium : null, work.year].filter(Boolean).join(" · ")}
      </p>
    </div>
  );
}
