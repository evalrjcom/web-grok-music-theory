import { createFileRoute } from "@tanstack/react-router";
import { DrillList } from "@/components/drill-list";
import { Shell } from "@/components/shell";

export const Route = createFileRoute("/sight")({ component: SightPage });

function SightPage() {
  return (
    <Shell>
      <p className="text-sm tracking-widest text-muted uppercase">Sight</p>
      <h1 className="mt-2 font-serif text-4xl">The page before the sound</h1>
      <p className="mt-4 leading-relaxed text-muted">
        Sight reading is not a memory test. Name the note, feel the pulse, then play. You can hear the line only after you have tried it.
      </p>
      <DrillList pillar="sight" />
    </Shell>
  );
}
