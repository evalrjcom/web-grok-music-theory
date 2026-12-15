import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { Session } from "@/components/session";
import { Shell } from "@/components/shell";
import { DRILLS, type DrillId, type Pillar } from "@/lib/music/catalog";

export const Route = createFileRoute("/train/$drillId")({ component: TrainPage });

const BACK: Record<Pillar, "/theory" | "/ear" | "/sight"> = {
  theory: "/theory",
  ear: "/ear",
  sight: "/sight",
};

function TrainPage() {
  const { drillId } = Route.useParams();
  const drill = DRILLS.find((d) => d.id === drillId);
  const plan = useMemo(() => (drill ? Array<DrillId>(8).fill(drill.id) : []), [drill]);

  if (!drill) {
    return (
      <Shell>
        <h1 className="font-serif text-3xl">That drill is not on the desk.</h1>
        <Link to="/" className="mt-4 inline-block text-sm text-muted">
          Back to the desk
        </Link>
      </Shell>
    );
  }

  return (
    <Shell>
      <Session drills={plan} heading={drill.pillar === "ear" ? "Ear" : drill.pillar === "sight" ? "Sight" : "Theory"} back={BACK[drill.pillar]} />
    </Shell>
  );
}
