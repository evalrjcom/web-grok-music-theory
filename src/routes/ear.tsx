import { createFileRoute } from "@tanstack/react-router";
import { DrillList } from "@/components/drill-list";
import { Shell } from "@/components/shell";

export const Route = createFileRoute("/ear")({ component: EarPage });

function EarPage() {
  return (
    <Shell>
      <p className="text-sm tracking-widest text-muted uppercase">Ear</p>
      <h1 className="mt-2 font-serif text-4xl">Hear it, then name it</h1>
      <p className="mt-4 leading-relaxed text-muted">
        Play the example, sing it back under your breath, then answer. Early levels give you more hearings. From level four the desk gets stingy on purpose — memory is part of the skill.
      </p>
      <DrillList pillar="ear" />
    </Shell>
  );
}
