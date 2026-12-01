import { useSuspenseQuery } from "@tanstack/react-query";
import { siteQuery, defaultSettings } from "@/lib/site.functions";
import { createFileRoute, Link } from "@tanstack/react-router";
import workPortrait from "@/assets/work-portrait.jpg";
import { imageSrc } from "@/lib/images";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About the Artist — IsratArt" },
      {
        name: "description",
        content:
          "Israt Jahan is a contemporary painter based in Dhaka, working between abstraction and figure. Exhibited worldwide, collected across three continents.",
      },
      { property: "og:title", content: "About the Artist — IsratArt" },
      {
        property: "og:description",
        content:
          "Israt Jahan is a contemporary painter based in Dhaka, working between abstraction and figure.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(siteQuery),
  component: AboutPage,
});

function AboutPage() {
  const { data } = useSuspenseQuery(siteQuery);
  const st = data.settings ?? defaultSettings;
  const achievements = data.achievements ?? [];
  return (
    <>
      <section className="mx-auto max-w-7xl px-6 py-16 md:px-8">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
          <div className="fade-up md:col-span-5">
            <img
              src={st.about_image_url ? imageSrc(st.about_image_url) : workPortrait}
              alt="Israt Jahan, a painted portrait of the artist wearing a mauve headscarf and glasses"
              width={1024}
              height={1280}
              loading="lazy"
              className="aspect-[4/5] w-full rounded-lg object-cover outline-1 -outline-offset-1 outline-black/5"
            />
          </div>
          <div className="fade-up-1 md:col-span-7">
            <p className="eyebrow mb-4">The Artist</p>
            <h1 className="mb-6 font-display text-4xl font-medium md:text-5xl">{st.about_title}</h1>
            {st.about_bio.split(/\n\s*\n/).map((para, i) => (
              <p
                key={i}
                className={
                  i === 0
                    ? "max-w-[52ch] text-lg leading-relaxed text-muted-foreground"
                    : "mt-4 max-w-[52ch] leading-relaxed text-muted-foreground"
                }
              >
                {para}
              </p>
            ))}
            {st.about_quote && (
              <blockquote className="mt-10 border-l-2 border-accent pl-6 font-display text-2xl italic leading-snug">
                "{st.about_quote}"
                {st.about_quote_author && (
                  <span className="mt-2 block text-sm not-italic text-muted-foreground">
                    — {st.about_quote_author}
                  </span>
                )}
              </blockquote>
            )}
            <div className="mt-10">
              <Link
                to="/commission"
                className="inline-flex items-center rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-accent"
              >
                Commission a piece
              </Link>
            </div>
          </div>
        </div>
      </section>

      {achievements.length > 0 && (
        <section className="border-t border-border">
          <div className="mx-auto max-w-7xl px-6 py-16 md:px-8">
            <p className="eyebrow mb-3">Achievements</p>
            <h2 className="mb-10 font-display text-3xl font-medium md:text-4xl">
              Exhibitions &amp; recognition
            </h2>
            <div className="space-y-12">
              {achievements.map((a) => (
                <article key={a.id} className="grid grid-cols-1 items-start gap-8 md:grid-cols-12">
                  {a.image_url && (
                    <div className="md:col-span-4">
                      <img
                        src={imageSrc(a.image_url)}
                        alt={a.title}
                        loading="lazy"
                        className="w-full rounded-lg object-cover outline-1 -outline-offset-1 outline-black/5"
                      />
                    </div>
                  )}
                  <div className={a.image_url ? "md:col-span-8" : "md:col-span-12"}>
                    {a.year && <span className="eyebrow">{a.year}</span>}
                    <h3 className="mt-2 font-display text-2xl font-medium">{a.title}</h3>
                    {a.description.split(/\n\s*\n/).map((para, i) => (
                      <p
                        key={i}
                        className="mt-3 max-w-[56ch] text-sm leading-relaxed text-muted-foreground"
                      >
                        {para}
                      </p>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
