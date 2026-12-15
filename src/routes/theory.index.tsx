import { createFileRoute, Link } from "@tanstack/react-router";
import { Shell } from "@/components/shell";
import { LESSONS, STAGES } from "@/lib/music/catalog";

export const Route = createFileRoute("/theory/")({ component: TheoryIndex });

function TheoryIndex() {
  return (
    <Shell>
      <p className="text-sm tracking-widest text-muted uppercase">Theory</p>
      <h1 className="mt-2 font-serif text-4xl">The written language</h1>
      <p className="mt-4 leading-relaxed text-muted">
        Each lesson is short on purpose. Read it once, then drill it until the level pips move. You can skip ahead — the desk does not lock doors.
      </p>
      <div className="mt-8 grid gap-8">
        {STAGES.map((stage) => (
          <section key={stage}>
            <h2 className="font-serif text-2xl">{stage}</h2>
            <ul className="mt-3 grid gap-2">
              {LESSONS.filter((l) => l.stage === stage).map((lesson) => (
                <li key={lesson.id}>
                  <Link to="/theory/$lessonId" params={{ lessonId: lesson.id }} className="block rounded-2xl border border-line px-4 py-4">
                    <span className="block text-lg">{lesson.title}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-muted">{lesson.summary}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Shell>
  );
}
