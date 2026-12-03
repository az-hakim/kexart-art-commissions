import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Expand } from "lucide-react";
import { siteQuery } from "@/lib/site.functions";
import { imageSrc, imageSrcSet } from "@/lib/images";
import { CommissionForm } from "@/components/CommissionForm";
import { Lightbox } from "@/components/Lightbox";

export const Route = createFileRoute("/work/$id")({
  loader: async ({ context, params }) => {
    const data = await context.queryClient.ensureQueryData(siteQuery);
    const work = data.artworks.find((w) => w.id === params.id);
    if (!work) throw notFound();
    return {
      id: work.id,
      title: work.title,
      description: work.description || `${work.medium} · ${work.year}`,
      image: work.image_url,
      medium: work.medium,
      year: work.year,
      dimensions: work.dimensions,
    };
  },
  head: ({ loaderData }) => {
    if (!loaderData)
      return {
        meta: [{ title: "Artwork not found — IsratArt" }, { name: "robots", content: "noindex" }],
      };
    const title = `${loaderData.title} — IsratArt`;
    const origin = import.meta.env["VITE_SITE_URL"] ?? "";
    // Uploaded images are storage paths; they are published through /img/*.
    const image = loaderData.image ? `${origin}${imageSrc(loaderData.image)}` : "";
    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "VisualArtwork",
      name: loaderData.title,
      description: loaderData.description.slice(0, 300),
      ...(image ? { image } : {}),
      ...(loaderData.medium ? { artMedium: loaderData.medium } : {}),
      ...(loaderData.year ? { dateCreated: String(loaderData.year) } : {}),
      ...(loaderData.dimensions ? { size: loaderData.dimensions } : {}),
      creator: { "@type": "Person", name: "Israt Jahan" },
    };
    return {
      meta: [
        { title },
        { name: "description", content: loaderData.description.slice(0, 160) },
        { property: "og:title", content: title },
        { property: "og:description", content: loaderData.description.slice(0, 160) },
        { property: "og:type", content: "article" },
        { property: "og:image", content: image },
        { property: "og:image:alt", content: loaderData.title },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:image", content: image },
      ],
      links: origin ? [{ rel: "canonical", href: `${origin}/work/${loaderData.id}` }] : [],
      scripts: [{ type: "application/ld+json", children: JSON.stringify(jsonLd) }],
    };
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-md py-32 text-center">
      <h1 className="font-display text-3xl">Artwork not found</h1>
      <Link
        to="/gallery"
        className="mt-6 inline-block text-sm text-accent underline underline-offset-4"
      >
        Back to gallery
      </Link>
    </div>
  ),
  errorComponent: () => (
    <p className="py-32 text-center text-sm text-muted-foreground">Could not load this artwork.</p>
  ),
  component: WorkPage,
});

function WorkPage() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(siteQuery);
  const work = data.artworks.find((w) => w.id === id)!;
  const photos = [
    work.image_url,
    ...data.images.filter((i) => i.artwork_id === id).map((i) => i.image_url),
  ];
  const [active, setActive] = useState(0);
  const [viewer, setViewer] = useState(false);
  const activeUrl = photos[active] ?? work.image_url;
  // Only the cover has a stored size; extra gallery photos fall back to a square box.
  const activeWidth = active === 0 ? work.image_width : 0;
  const activeHeight = active === 0 ? work.image_height : 0;
  const purchasable = work.for_sale && !work.sold;
  const details = [
    ["Medium", work.medium],
    ["Dimensions", work.dimensions],
    ["Year", String(work.year)],
    ["Category", work.category],
  ].filter(([, v]) => v);

  return (
    <section className="mx-auto max-w-7xl px-5 py-8 sm:px-6 md:px-8 md:py-12">
      <Link
        to="/gallery"
        className="text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground"
      >
        ← Gallery
      </Link>
      <div className="mt-6 grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-12">
        <div className="md:col-span-7">
          <button
            type="button"
            onClick={() => setViewer(true)}
            aria-label={`View ${work.title} full screen`}
            className="group relative block w-full cursor-zoom-in rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <img
              src={imageSrc(activeUrl)}
              srcSet={imageSrcSet(activeUrl, activeWidth)}
              sizes="(min-width: 768px) 58vw, 92vw"
              alt={work.title}
              width={activeWidth || 1024}
              height={activeHeight || 1024}
              decoding="async"
              className="h-auto w-full rounded-lg bg-secondary object-contain outline-1 -outline-offset-1 outline-black/5"
            />
            <span
              aria-hidden="true"
              className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-background/85 text-foreground opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
            >
              <Expand className="h-4 w-4" />
            </span>
          </button>
          {photos.length > 1 && (
            <div className="mt-4 flex flex-wrap gap-3">
              {photos.map((p, i) => (
                <button
                  key={p + i}
                  onClick={() => setActive(i)}
                  aria-label={`View photo ${i + 1}`}
                  className={`overflow-hidden rounded-md ring-offset-2 ring-offset-background ${i === active ? "ring-2 ring-accent" : "opacity-70 hover:opacity-100"}`}
                >
                  <img
                    src={imageSrc(p)}
                    alt=""
                    className="h-16 w-16 object-cover sm:h-20 sm:w-20"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="md:col-span-5">
          <h1 className="font-display text-3xl font-medium sm:text-4xl md:text-5xl">
            {work.title}
          </h1>
          <p className="mt-3 text-lg">
            {work.sold ? (
              <span className="text-muted-foreground">Sold</span>
            ) : purchasable ? (
              work.price || "Available — price on request"
            ) : (
              <span className="text-muted-foreground">Not for sale</span>
            )}
          </p>
          {work.description && (
            <p className="mt-6 whitespace-pre-line leading-relaxed text-muted-foreground">
              {work.description}
            </p>
          )}
          <dl className="mt-8 space-y-2 border-t border-border pt-6 text-sm">
            {details.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-10">
            <p className="eyebrow mb-4">
              {purchasable ? "Enquire to buy" : "Commission something similar"}
            </p>
            <CommissionForm
              artworkId={work.id}
              defaultType={purchasable ? "Purchase Inquiry" : "Custom Work"}
              placeholder={
                purchasable
                  ? `I'm interested in "${work.title}"...`
                  : `I'd love a piece like "${work.title}"...`
              }
            />
          </div>
        </div>
      </div>
      <Lightbox
        open={viewer}
        photos={photos.map((url, i) => ({
          url,
          width: i === 0 ? work.image_width : null,
        }))}
        index={active}
        title={work.title}
        details={[
          ["Medium", work.medium],
          ["Dimensions", work.dimensions],
          ["Year", work.year],
          ["Category", work.category],
        ]}
        onClose={() => setViewer(false)}
        onIndex={setActive}
      />
    </section>
  );
}
