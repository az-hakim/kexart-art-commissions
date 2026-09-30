import { Link } from "@tanstack/react-router";

export function SiteHeader() {
  return (
    <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 md:px-8">
      <Link to="/" className="flex items-center gap-2">
        <span className="font-display text-2xl font-semibold tracking-tight">
          IsratArt
        </span>
        <span className="mt-1 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          Studio
        </span>
      </Link>
      <div className="flex items-center gap-4 text-sm font-medium md:gap-8">
        <Link
          to="/gallery"
          className="hidden text-muted-foreground transition-colors hover:text-foreground sm:block"
          activeProps={{ className: "text-foreground" }}
        >
          Gallery
        </Link>
        <Link
          to="/about"
          className="hidden text-muted-foreground transition-colors hover:text-foreground sm:block"
          activeProps={{ className: "text-foreground" }}
        >
          About
        </Link>
        <Link
          to="/process"
          className="hidden text-muted-foreground transition-colors hover:text-foreground sm:block"
          activeProps={{ className: "text-foreground" }}
        >
          Process
        </Link>
        <Link
          to="/commission"
          className="rounded-full bg-primary px-5 py-2.5 text-primary-foreground transition-colors hover:bg-accent"
        >
          Commission
        </Link>
      </div>
    </nav>
  );
}
