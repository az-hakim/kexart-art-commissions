export function SiteFooter() {
  return (
    <footer className="border-t border-border py-8">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 text-xs text-muted-foreground md:px-8">
        <span>© 2026 IsratArt Studio</span>
        <div className="flex gap-6">
          <a href="#" className="transition-colors hover:text-foreground">
            Instagram
          </a>
          <a href="#" className="transition-colors hover:text-foreground">
            Behance
          </a>
          <a href="mailto:studio@isratart.com" className="transition-colors hover:text-foreground">
            Contact
          </a>
        </div>
      </div>
    </footer>
  );
}
