import { Link, useRouterState } from "@tanstack/react-router";
import { BookOpen, Compass, Ear, Eye, LayoutGrid } from "lucide-react";
import { DRILL_MAP, type DrillId, type Pillar } from "@/lib/music/catalog";
import { dayStreak, useProgress } from "@/lib/music/progress";
import { cn } from "@/lib/cn";

const NAV: { href: string; label: string; icon: typeof Ear; pillar?: Pillar }[] = [
  { href: "/", label: "Desk", icon: LayoutGrid },
  { href: "/theory", label: "Theory", icon: BookOpen, pillar: "theory" },
  { href: "/ear", label: "Ear", icon: Ear, pillar: "ear" },
  { href: "/sight", label: "Sight", icon: Eye, pillar: "sight" },
  { href: "/lab", label: "Lab", icon: Compass },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const days = useProgress((s) => s.days);
  const streak = dayStreak(days);

  const train = path.startsWith("/train/") ? (path.split("/")[2] as DrillId) : undefined;
  const trainPillar = train && DRILL_MAP[train] ? DRILL_MAP[train].pillar : undefined;

  return (
    <div className="min-h-dvh bg-bg text-fg">
      <header className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2">
            <Mark />
            <span className="font-serif text-xl tracking-tight">Canto</span>
          </Link>
          <p className="text-sm tabular-nums text-muted">{streak > 0 ? `${streak} day streak` : ""}</p>
        </div>
      </header>
      <div className="mx-auto min-h-[calc(100dvh-3.5rem)] max-w-3xl px-4 pt-5 pb-28">{children}</div>
      <nav className="nav-pad fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg/95 backdrop-blur">
        <ul className="mx-auto grid max-w-3xl grid-cols-5">
          {NAV.map((item) => {
            const on =
              item.href === "/"
                ? path === "/" || path === "/round"
                : path === item.href || path.startsWith(`${item.href}/`) || trainPillar === item.pillar;
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  to={item.href}
                  className={cn(
                    "relative flex min-h-14 flex-col items-center justify-center gap-1 text-xs transition-colors duration-200",
                    on ? "text-fg" : "text-muted",
                  )}
                >
                  <Icon className="size-5" strokeWidth={1.75} />
                  {item.label}
                  <span className={cn("absolute bottom-1.5 h-px w-4 bg-sage transition-opacity duration-200", on ? "opacity-100" : "opacity-0")} />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

function Mark() {
  return (
    <svg viewBox="0 0 28 28" className="size-7 text-fg" aria-hidden="true">
      {[8, 12, 16, 20, 24].map((y) => (
        <line key={y} x1="3" x2="18" y1={y} y2={y} stroke="currentColor" strokeWidth="1.2" />
      ))}
      <ellipse cx="20" cy="12" rx="3.2" ry="2.4" transform="rotate(-18 20 12)" className="fill-sage" />
    </svg>
  );
}

export function Pips({ level }: { level: number }) {
  return (
    <span className="inline-flex gap-1" aria-label={`Level ${level} of 6`}>
      {Array.from({ length: 6 }, (_, i) => (
        <span key={i} className={cn("h-1.5 rounded-full transition-all duration-300", i < level ? "w-3.5 bg-sage" : "w-3 bg-surface-2")} />
      ))}
    </span>
  );
}

export function Paper({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("rounded-2xl bg-paper px-3 py-4 text-ink", className)}>{children}</div>;
}
