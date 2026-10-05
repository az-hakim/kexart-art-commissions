import { useQuery } from "@tanstack/react-query";
import { siteQuery } from "@/lib/site.functions";
import { Newsletter } from "./Newsletter";

export function SiteFooter() {
  const { data } = useQuery(siteQuery);
  const st = data?.settings;
  return (
    <>
    <Newsletter text={st?.newsletter_text ?? ""} />
    <footer className="border-t border-border py-8">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 text-xs text-muted-foreground md:px-8">
        <span>© 2026 IsratArt Studio</span>
        <div className="flex gap-6">
          {st?.instagram_url && (
            <a href={st.instagram_url} target="_blank" rel="noreferrer" className="transition-colors hover:text-foreground">
              Instagram
            </a>
          )}
          {st?.behance_url && (
            <a href={st.behance_url} target="_blank" rel="noreferrer" className="transition-colors hover:text-foreground">
              Behance
            </a>
          )}
          <a href={`mailto:${st?.contact_email ?? "studio@isratart.com"}`} className="transition-colors hover:text-foreground">
            Contact
          </a>
        </div>
      </div>
    </footer>
    </>
  );
}
