import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { BRAND } from "@/lib/brand";

const links = [
  { to: "/gallery", label: "Gallery" },
  { to: "/about", label: "About" },
  { to: "/process", label: "Process" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-4 sm:px-6 sm:py-5 md:px-8 md:py-6">
        <Link to="/" className="flex min-w-0 items-center gap-2">
          <span className="font-display text-xl font-semibold tracking-tight sm:text-2xl">
            {BRAND.name}
          </span>
          <span className="mt-1 hidden text-[10px] uppercase tracking-[0.2em] text-muted-foreground sm:inline">
            {BRAND.suffix}
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-2 text-sm font-medium sm:gap-4 md:gap-8">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="hidden text-muted-foreground transition-colors hover:text-foreground sm:block"
              activeProps={{ className: "text-foreground" }}
            >
              {l.label}
            </Link>
          ))}
          <Link
            to="/commission"
            className="inline-flex min-h-10 items-center rounded-full bg-primary px-4 py-2 text-primary-foreground transition-colors hover:bg-accent sm:px-5 sm:py-2.5"
          >
            Commission
          </Link>

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <button
                type="button"
                aria-label="Open menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
            </DialogTrigger>
            <DialogContent className="max-w-xs">
              <DialogTitle className="font-display text-xl font-medium">Menu</DialogTitle>
              <div className="mt-4 flex flex-col gap-1">
                <Link
                  to="/"
                  onClick={() => setOpen(false)}
                  className="rounded-md px-3 py-3 text-sm hover:bg-secondary"
                >
                  Home
                </Link>
                {links.map((l) => (
                  <Link
                    key={l.to}
                    to={l.to}
                    onClick={() => setOpen(false)}
                    className="rounded-md px-3 py-3 text-sm hover:bg-secondary"
                    activeProps={{ className: "font-medium" }}
                  >
                    {l.label}
                  </Link>
                ))}
                <Link
                  to="/commission"
                  onClick={() => setOpen(false)}
                  className="rounded-md px-3 py-3 text-sm hover:bg-secondary"
                >
                  Commission a piece
                </Link>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </nav>
  );
}
