import { createFileRoute, Link } from "@tanstack/react-router";
import { DRILLS, LESSONS, STAGES, drillsFor, type Pillar } from "@/lib/music/catalog";
import { useProgress } from "@/lib/music/progress";
import { Shell } from "@/components/shell";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const skills = useProgress((s) => s.skills);
  const xp = useProgress((s) => s.xp);
  const next = [...DRILLS].sort((a, b) => {
    const la = skills[a.id]?.level ?? 1;
    const lb = skills[b.id]?.level ?? 1;
    const aa = (skills[a.id]?.correct ?? 0) + (skills[a.id]?.wrong ?? 0);
    const bb = (skills[b.id]?.correct ?? 0) + (skills[b.id]?.wrong ?? 0);
    return la - lb || aa - bb;
  })[0];

  return (
    <Shell>
      <p className="text-sm tracking-widest text-muted uppercase">Practice desk</p>
      <h1 className="mt-2 max-w-sm font-serif text-4xl leading-tight">Read it. Hear it. Name it.</h1>
      <p className="mt-4 max-w-prose leading-relaxed text-muted">
        A studio for theory, ear training, and sight reading — from the staff and the first half step through secondary dominants. Nothing here is a video. You answer, and the desk tells you why.
      </p>

      <Link to="/round" className="mt-6 block rounded-2xl bg-fg px-5 py-4 text-bg">
        <span className="block font-medium">Start a round</span>
        <span className="mt-1 block text-sm text-bg/70">Six questions. Two from each desk.</span>
      </Link>

      <Link
        to="/train/$drillId"
        params={{ drillId: next.id }}
        className="mt-3 block rounded-2xl border border-line px-5 py-4"
      >
        <span className="text-sm text-muted">Continue</span>
        <span className="mt-1 block text-lg">{next.title}</span>
        <span className="mt-1 block text-sm text-muted">{next.blurb}</span>
      </Link>

      <div className="mt-6 grid gap-3">
        <PillarCard pillar="theory" href="/theory" title="Theory" copy="Scales, intervals, chords, and what the Roman numerals are doing." />
        <PillarCard pillar="ear" href="/ear" title="Ear" copy="Direction, solfege, intervals, qualities, melodies, progressions." />
        <PillarCard pillar="sight" href="/sight" title="Sight" copy="Name a note, tap a rhythm, play a line you have not heard." />
      </div>

      <section className="mt-10">
        <h2 className="font-serif text-2xl">Path</h2>
        <p className="mt-2 text-sm text-muted">{xp > 0 ? `${xp} points on this desk.` : "Twelve lessons. Open any of them."}</p>
        <ol className="mt-4 grid gap-4">
          {STAGES.map((stage) => (
            <li key={stage}>
              <p className="text-sm tracking-widest text-muted uppercase">{stage}</p>
              <ul className="mt-2 divide-y divide-line rounded-2xl border border-line">
                {LESSONS.filter((l) => l.stage === stage).map((lesson, i) => (
                  <li key={lesson.id}>
                    <Link to="/theory/$lessonId" params={{ lessonId: lesson.id }} className="flex items-baseline justify-between gap-3 px-4 py-3">
                      <span>
                        <span className="text-muted tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                        <span className="ml-3">{lesson.title}</span>
                      </span>
                      <span className="shrink-0 text-sm text-muted">{lesson.minutes} min</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>
    </Shell>
  );
}

function PillarCard({ pillar, href, title, copy }: { pillar: Pillar; href: "/theory" | "/ear" | "/sight"; title: string; copy: string }) {
  const skills = useProgress((s) => s.skills);
  const list = drillsFor(pillar);
  const avg = list.reduce((sum, d) => sum + (skills[d.id]?.level ?? 1), 0) / list.length;
  return (
    <Link to={href} className="block rounded-2xl border border-line bg-surface px-5 py-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-serif text-2xl">{title}</h2>
        <span className="text-sm tabular-nums text-muted">Lv {avg.toFixed(1)}</span>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted">{copy}</p>
    </Link>
  );
}
