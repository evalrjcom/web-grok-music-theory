import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Session } from "@/components/session";
import { Shell } from "@/components/shell";
import type { DrillId } from "@/lib/music/catalog";
import { makeRound } from "@/lib/music/questions";
import { useProgress, whenProgressReady } from "@/lib/music/progress";

export const Route = createFileRoute("/round")({ component: RoundPage });

function weakness(id: DrillId): number {
  const stat = useProgress.getState().statOf(id);
  const attempts = stat.correct + stat.wrong;
  if (attempts === 0) return 1.35;
  return 0.55 + (stat.wrong / attempts) * 2.4 + (stat.wrongStreak > 0 ? 0.6 : 0);
}

function RoundPage() {
  const [plan, setPlan] = useState<DrillId[] | null>(null);
  useEffect(() => {
    let live = true;
    void whenProgressReady().then(() => {
      if (live) setPlan(makeRound(weakness));
    });
    return () => {
      live = false;
    };
  }, []);

  return (
    <Shell>
      {plan ? (
        <Session drills={plan} heading="Mixed round" back="/" />
      ) : (
        <p className="text-muted">Choosing six questions…</p>
      )}
    </Shell>
  );
}