import { Link } from "@tanstack/react-router";
import { Pips } from "@/components/shell";
import { drillsFor, type Pillar } from "@/lib/music/catalog";
import { useProgress } from "@/lib/music/progress";

export function DrillList({ pillar }: { pillar: Pillar }) {
  const skills = useProgress((s) => s.skills);
  const list = drillsFor(pillar);
  return (
    <ul className="mt-6 grid gap-2">
      {list.map((drill) => {
        const stat = skills[drill.id];
        const seen = (stat?.correct ?? 0) + (stat?.wrong ?? 0);
        const level = stat?.level ?? 1;
        return (
          <li key={drill.id}>
            <Link to="/train/$drillId" params={{ drillId: drill.id }} className="block rounded-2xl border border-line px-4 py-4">
              <span className="flex items-center justify-between gap-3">
                <span className="text-lg">{drill.title}</span>
                <Pips level={level} />
              </span>
              <span className="mt-2 block text-sm leading-relaxed text-muted">{drill.blurb}</span>
              <span className="mt-2 block text-xs tabular-nums text-muted">
                {seen === 0 ? "Not started" : `${stat?.correct ?? 0} correct · ${seen} tried`}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
