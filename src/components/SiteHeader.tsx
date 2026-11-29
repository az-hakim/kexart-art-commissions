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
    <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 md:px-8">
      <Link to="/" className="flex items-center gap-2">
        <span className="font-display text-2xl font-semibold tracking-tight">{BRAND.name}</span>
        <span className="mt-1 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          {BRAND.suffix}
        </span>
      </Link>

      <div className="flex items-center gap-4 text-sm font-medium md:gap-8">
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
          className="rounded-full bg-primary px-5 py-2.5 text-primary-foreground transition-colors hover:bg-accent"
        >
          Commission
        </Link>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <button
              type="button"
              aria-label="Open menu"
              className="rounded-full p-2 text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:hidden"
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
                className="rounded-md px-3 py-2.5 text-sm hover:bg-secondary"
              >
                Home
              </Link>
              {links.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  onClick={() => setOpen(false)}
                  className="rounded-md px-3 py-2.5 text-sm hover:bg-secondary"
                  activeProps={{ className: "font-medium" }}
                >
                  {l.label}
                </Link>
              ))}
              <Link
                to="/commission"
                onClick={() => setOpen(false)}
                className="rounded-md px-3 py-2.5 text-sm hover:bg-secondary"
              >
                Commission a piece
              </Link>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </nav>
  );
}
