import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { Paper, Shell } from "@/components/shell";
import { Staff } from "@/components/staff";
import { DRILL_MAP, lessonById } from "@/lib/music/catalog";

export const Route = createFileRoute("/theory/$lessonId")({ component: LessonPage });

function LessonPage() {
  const { lessonId } = Route.useParams();
  const lesson = lessonById(lessonId);

  return (
    <Shell>
      <Link to="/theory" className="inline-flex min-h-11 items-center gap-1 text-sm text-muted">
        <ChevronLeft className="size-4" />
        Theory
      </Link>
      {!lesson ? (
        <div className="mt-6">
          <h1 className="font-serif text-3xl">That lesson is not on the stand.</h1>
          <Link to="/theory" className="mt-4 inline-block text-sage">
            Back to the path
          </Link>
        </div>
      ) : (
        <article className="mt-3">
          <p className="text-sm tracking-widest text-muted uppercase">{lesson.stage}</p>
          <h1 className="mt-2 font-serif text-4xl">{lesson.title}</h1>
          <p className="mt-3 text-sm text-muted">{lesson.minutes} min · then drill {DRILL_MAP[lesson.drill].title}</p>
          <div className="mt-6 grid gap-4">
            {lesson.blocks.map((block, i) => {
              if (block.type === "h") return <h2 key={i} className="mt-2 font-serif text-2xl">{block.text}</h2>;
              if (block.type === "p") return <p key={i} className="leading-relaxed text-fg/90">{block.text}</p>;
              if (block.type === "ul") {
                return (
                  <ul key={i} className="grid gap-2 pl-4">
                    {block.items.map((item) => (
                      <li key={item} className="list-disc leading-relaxed text-fg/90">{item}</li>
                    ))}
                  </ul>
                );
              }
              if (block.type === "note") {
                return (
                  <p key={i} className="border-l-2 border-sage py-1 pl-4 leading-relaxed text-fg/90">
                    {block.text}
                  </p>
                );
              }
              return (
                <Paper key={i}>
                  <Staff data={block.staff} caption={block.caption} />
                </Paper>
              );
            })}
          </div>
          <Link
            to="/train/$drillId"
            params={{ drillId: lesson.drill }}
            className="mt-8 flex min-h-12 items-center justify-center rounded-2xl bg-fg px-4 text-bg"
          >
            Drill · {DRILL_MAP[lesson.drill].title}
          </Link>
        </article>
      )}
    </Shell>
  );
}
