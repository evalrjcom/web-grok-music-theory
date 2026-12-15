import { Link } from "@tanstack/react-router";
import { ChevronLeft, Play, Undo2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Piano, rangeAround } from "@/components/piano";
import { Paper, Pips } from "@/components/shell";
import { Staff } from "@/components/staff";
import { audioNow, playMidi, playTones, scheduleClicks } from "@/lib/music/audio";
import { DRILL_MAP, type DrillId } from "@/lib/music/catalog";
import { listenForMidi } from "@/lib/music/pitch";
import { gradeRhythmTaps, matchesMidi, makeQuestion, type Question } from "@/lib/music/questions";
import { useProgress, whenProgressReady } from "@/lib/music/progress";
import { pcOf } from "@/lib/music/theory";
import { cn } from "@/lib/cn";

type Mark = { delta: number; ok: boolean };

export function Session({ drills, heading, back }: { drills: DrillId[]; heading: string; back: string }) {
  const record = useProgress((s) => s.record);
  const levelOf = useProgress((s) => s.levelOf);
  const [index, setIndex] = useState(0);
  const [q, setQ] = useState<Question | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [ok, setOk] = useState<boolean | null>(null);
  const [plays, setPlays] = useState(0);
  const [pos, setPos] = useState(0);
  const [misses, setMisses] = useState(0);
  const [entered, setEntered] = useState<number[]>([]);
  const [wrongMidi, setWrongMidi] = useState<number | null>(null);
  const [lastGood, setLastGood] = useState<number | null>(null);
  const [results, setResults] = useState<{ drill: DrillId; ok: boolean }[]>([]);
  const [phase, setPhase] = useState<"idle" | "count" | "tap" | "done">("idle");
  const [countNum, setCountNum] = useState<number | null>(null);
  const [tapCount, setTapCount] = useState(0);
  const [marks, setMarks] = useState<Mark[] | null>(null);
  const [ready, setReady] = useState(() => useProgress.persist.hasHydrated());
  const [queue, setQueue] = useState<DrillId[]>(drills);
  const [hearing, setHearing] = useState(false);
  const [singNote, setSingNote] = useState<string | null>(null);
  const [walk, setWalk] = useState<number | null>(null);

  const locked = useRef(false);
  const taps = useRef<number[]>([]);
  const originRef = useRef(0);
  const downRef = useRef(0);
  const timers = useRef<number[]>([]);
  const runId = useRef(0);
  const phaseRef = useRef(phase);
  const posRef = useRef(0);
  const missesRef = useRef(0);
  const enteredRef = useRef<number[]>([]);
  const qRef = useRef<Question | null>(null);
  const okRef = useRef<boolean | null>(null);
  const queueRef = useRef(queue);
  const indexRef = useRef(index);
  const singGen = useRef(0);
  const pending = useRef<{ drill: DrillId; wait: number; wave: number }[]>([]);
  const waves = useRef<number[]>([]);
  qRef.current = q;
  okRef.current = ok;
  queueRef.current = queue;
  indexRef.current = index;
  // Do not copy `phase` into phaseRef here. The audio clock sets the ref a
  // frame before React state, and a render in that gap was cancelling the downbeat.

  function clearTimers() {
    runId.current += 1;
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }

  // Cancel a live count-in before paint when the question index changes.
  // Waiting for the effect let the old grader score the next question.
  const indexSeen = useRef(index);
  if (indexSeen.current !== index) {
    indexSeen.current = index;
    clearTimers();
  }

  // Wall-clock timeouts drift away from the AudioContext clock and open or
  // close the tap window early. Reschedule against audioNow until due.
  function afterAudio(delay: number, fn: () => void) {
    const token = runId.current;
    const due = audioNow() + delay;
    const tick = () => {
      if (token !== runId.current) return;
      const remain = due - audioNow();
      if (remain <= 0.02) {
        fn();
        return;
      }
      const id = window.setTimeout(tick, Math.min(80, Math.max(16, remain * 1000)));
      timers.current.push(id);
    };
    tick();
  }

  useEffect(() => {
    let live = true;
    void whenProgressReady().then(() => {
      if (live) setReady(true);
    });
    return () => {
      live = false;
    };
  }, []);

  const drillNow = queue[index];
  useEffect(() => {
    clearTimers();
    singGen.current += 1;
    // Depend on the drill at this index, not the queue array. Inserting a
    // return later in the queue must not wipe the explanation on screen.
    if (!ready || !drillNow) return;
    locked.current = false;
    const level = useProgress.getState().levelOf(drillNow);
    setQ(makeQuestion(drillNow, level));
    setPicked(null);
    setOk(null);
    setPlays(0);
    posRef.current = 0;
    missesRef.current = 0;
    enteredRef.current = [];
    setPos(0);
    setMisses(0);
    setEntered([]);
    setWrongMidi(null);
    setLastGood(null);
    setHearing(false);
    setSingNote(null);
    setWalk(null);
    phaseRef.current = "idle";
    setPhase("idle");
    setCountNum(null);
    setTapCount(0);
    setMarks(null);
    taps.current = [];
  }, [index, drillNow, ready]);

  useEffect(() => () => clearTimers(), []);

  function finish(correct: boolean) {
    const current = qRef.current;
    if (!current || locked.current) return;
    locked.current = true;
    clearTimers();
    setOk(correct);
    record(current.drill, correct);
    setResults((r) => [...r, { drill: current.drill, ok: correct }]);
    // A miss returns after 1, then 3, then 7 correct answers, and stops after the third miss.
    if (!correct) {
      const at = indexRef.current;
      const wave = (waves.current[at] ?? 0) + 1;
      waves.current[at] = wave;
      if (wave <= 3 && queueRef.current.length < drills.length + 9) {
        const desired = wave === 1 ? 1 : wave === 2 ? 3 : 7;
        const remaining = queueRef.current.length - at - 1;
        const wait = Math.min(desired, remaining);
        if (wait <= 0) {
          waves.current.splice(at + 1, 0, wave);
          setQueue((items) => {
            const next = items.slice();
            next.splice(at + 1, 0, current.drill);
            return next;
          });
        } else {
          pending.current.push({ drill: current.drill, wait, wave });
        }
      }
    } else if (pending.current.length) {
      const at = indexRef.current;
      const due: { drill: DrillId; wave: number }[] = [];
      pending.current = pending.current.filter((item) => {
        item.wait -= 1;
        if (item.wait <= 0) {
          due.push(item);
          return false;
        }
        return true;
      });
      if (due.length && queueRef.current.length + due.length <= drills.length + 9) {
        waves.current.splice(at + 1, 0, ...due.map((item) => item.wave));
        setQueue((items) => {
          const next = items.slice();
          next.splice(at + 1, 0, ...due.map((item) => item.drill));
          return next;
        });
      }
    }
  }

  function hearLine() {
    const current = qRef.current;
    if (!current?.read) return;
    const midis = current.read.midis;
    playTones(midis.map((midi, i) => ({ midi, at: i * 0.42, dur: 0.4 })));
    clearTimers();
    setWalk(0);
    midis.forEach((_, i) => {
      if (i === 0) return;
      timers.current.push(window.setTimeout(() => setWalk(i), i * 420));
    });
    timers.current.push(window.setTimeout(() => setWalk(null), midis.length * 420 + 40));
  }

  function hear(audio = q?.audio) {
    if (!audio?.length) return;
    if (ok === null && q && plays >= q.replays) return;
    // playTones returns 0 when the context cannot start. Don't burn a replay on silence.
    if (playTones(audio) <= 0) return;
    if (ok === null) setPlays((n) => n + 1);
  }

  function choose(id: string) {
    const current = qRef.current;
    if (!current?.choices || okRef.current !== null || locked.current) return;
    setPicked(id);
    finish(id === current.answerId);
  }

  function setNotes(next: number[]) {
    enteredRef.current = next;
    setEntered(next);
  }

  function onPiano(midi: number) {
    const current = qRef.current;
    if (!current || okRef.current !== null || locked.current) return;
    playMidi(midi, 0.32);
    if (current.read?.chord) {
      const need = current.read.midis;
      if (enteredRef.current.includes(midi)) return;
      if (!need.includes(midi)) {
        missesRef.current += 1;
        setMisses(missesRef.current);
        setWrongMidi(midi);
        return;
      }
      const next = [...enteredRef.current, midi];
      setNotes(next);
      setLastGood(midi);
      setWrongMidi(null);
      if (need.every((note) => next.includes(note))) finish(missesRef.current === 0);
      return;
    }
    if (current.read) {
      const expect = current.read.midis[posRef.current];
      if (midi === expect) {
        const n = posRef.current + 1;
        posRef.current = n;
        setPos(n);
        setLastGood(midi);
        setWrongMidi(null);
        if (n >= current.read.midis.length) finish(missesRef.current === 0);
      } else {
        missesRef.current += 1;
        setMisses(missesRef.current);
        setWrongMidi(midi);
      }
      return;
    }
    if (current.dictate && enteredRef.current.length < current.dictate.midis.length) {
      setNotes([...enteredRef.current, midi]);
    }
  }

  function skipNote() {
    const current = qRef.current;
    if (!current?.read || okRef.current !== null || locked.current) return;
    if (current.read.chord) {
      const missing = current.read.midis.find((note) => !enteredRef.current.includes(note));
      if (missing == null) return;
      playMidi(missing, 0.35);
      missesRef.current += 1;
      setMisses(missesRef.current);
      const next = [...enteredRef.current, missing];
      setNotes(next);
      setLastGood(missing);
      setWrongMidi(null);
      if (current.read.midis.every((note) => next.includes(note))) finish(false);
      return;
    }
    const midi = current.read.midis[posRef.current];
    playMidi(midi, 0.35);
    setLastGood(midi);
    setWrongMidi(null);
    missesRef.current += 1;
    setMisses(missesRef.current);
    const n = posRef.current + 1;
    posRef.current = n;
    setPos(n);
    if (n >= current.read.midis.length) finish(false);
  }

  function submitDictation() {
    if (!q?.dictate || ok !== null || locked.current) return;
    const notes = enteredRef.current;
    const good =
      notes.length === q.dictate.midis.length &&
      q.dictate.midis.every((midi, i) => matchesMidi(notes[i], midi, q.dictate!.match));
    finish(good);
  }

  function beginRhythm() {
    const current = qRef.current;
    if (!current?.rhythm || okRef.current !== null || phaseRef.current !== "idle") return;
    phaseRef.current = "count";
    clearTimers();
    const unit = 60 / current.rhythm.bpm;
    const pulse = current.rhythm.pulse || 1;
    const step = unit * pulse;
    const total = current.rhythm.events.reduce((sum, event) => sum + event.len, 0);
    let origin = 0;
    try {
      const clicks: { at: number; accent?: boolean }[] = [];
      for (let i = 0; i < current.rhythm.countIn; i++) clicks.push({ at: i * step, accent: i === 0 });
      const barClicks = Math.max(1, Math.round(total / pulse));
      for (let i = 0; i <= barClicks; i++) clicks.push({ at: (current.rhythm.countIn + i) * step, accent: i === 0 });
      origin = scheduleClicks(clicks).origin;
    } catch {
      phaseRef.current = "idle";
      setPhase("idle");
      return;
    }
    originRef.current = origin;
    downRef.current = current.rhythm.countIn * step;
    taps.current = [];
    setTapCount(0);
    setMarks(null);
    setPhase("count");
    setCountNum(1);
    // The digit changes when a click is due, not on a 40 ms poll.
    for (let i = 1; i < current.rhythm.countIn; i++) {
      afterAudio(Math.max(0, origin + i * step - audioNow()), () => setCountNum(i + 1));
    }
    afterAudio(Math.max(0.02, origin + downRef.current - audioNow()), () => {
      phaseRef.current = "tap";
      setPhase("tap");
      setCountNum(null);
    });
    afterAudio(Math.max(0.05, origin + downRef.current + total * unit + 0.45 - audioNow()), () => gradeRhythm());
  }

  function gradeRhythm() {
    const current = qRef.current;
    if (!current?.rhythm || locked.current) return;
    const beat = 60 / current.rhythm.bpm;
    let cursor = 0;
    const expected: number[] = [];
    for (const event of current.rhythm.events) {
      if (!event.rest) expected.push(cursor * beat);
      cursor += event.len;
    }
    const sounding = current.rhythm.events.filter((e) => !e.rest);
    if (!sounding.length || !expected.length) {
      setPhase("done");
      phaseRef.current = "done";
      finish(false);
      return;
    }
    const minLen = Math.min(...sounding.map((e) => e.len));
    const tol = Math.min(0.2, Math.max(0.09, minLen * beat * 0.45));
    const { marks: nextMarks, extra } = gradeRhythmTaps(expected, taps.current, tol);
    setMarks(nextMarks);
    setPhase("done");
    phaseRef.current = "done";
    finish(extra === 0 && nextMarks.every((m) => m.ok));
  }

  function tapRhythm() {
    // phase state lags the audio clock by a frame; the ref flips on the beat.
    if (phaseRef.current !== "tap") return;
    const rel = audioNow() - originRef.current - downRef.current;
    if (rel < -0.08) return;
    taps.current.push(Math.max(0, rel));
    setTapCount(taps.current.length);
  }

  async function sing() {
    const current = qRef.current;
    if (!current?.sing || okRef.current !== null || locked.current || hearing) return;
    const gen = ++singGen.current;
    setHearing(true);
    setSingNote(null);
    try {
      const midi = await listenForMidi(() => gen !== singGen.current);
      if (gen !== singGen.current || locked.current || !qRef.current?.sing) return;
      if (midi == null) {
        setSingNote("No steady pitch. Try again, or choose an answer.");
        return;
      }
      const good = pcOf(midi) === pcOf(qRef.current.sing.midi);
      setSingNote(good ? "That was the pitch." : `Heard ${midiName(midi)}.`);
      finish(good);
    } catch {
      if (gen === singGen.current) setSingNote("Microphone unavailable. Choose an answer instead.");
    } finally {
      if (gen === singGen.current) setHearing(false);
    }
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const current = qRef.current;
      if (!current || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if ((current.read || current.dictate) && okRef.current === null) {
        const from = rangeAround((current.read?.midis ?? current.dictate?.midis) || [60]).from;
        const midi = midiForKeyboard(e.key, from);
        if (midi != null) {
          e.preventDefault();
          onPiano(midi);
          return;
        }
      }
      if (current.choices && okRef.current === null && /^[1-4]$/.test(e.key)) {
        const choice = current.choices[Number(e.key) - 1];
        if (choice) choose(choice.id);
      }
      if (current.rhythm && (e.key === " " || e.key === "Enter")) {
        if (phaseRef.current === "count" || phaseRef.current === "tap") e.preventDefault();
        if (phaseRef.current === "tap") tapRhythm();
      }
      if (e.key === "Backspace" && current.dictate && okRef.current === null) {
        e.preventDefault();
        setNotes(enteredRef.current.slice(0, -1));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // Handlers read refs, so one listener survives the count-in re-renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (index >= queue.length) {
    const right = results.filter((r) => r.ok).length;
    return (
      <div>
        <p className="text-sm text-muted">Round complete</p>
        <h1 className="mt-1 font-serif text-3xl">{right} of {results.length}</h1>
        <p className="mt-3 leading-relaxed text-muted">
          {right === results.length
            ? "Clean round. The next one will sit a little higher if those streaks held."
            : "The misses are the lesson. The explanation under each question is worth more than the score."}
        </p>
        <ul className="mt-6 divide-y divide-line rounded-2xl border border-line">
          {results.map((r, i) => (
            <li key={i} className="flex items-center justify-between px-4 py-3 text-sm">
              <span>{DRILL_MAP[r.drill].title}</span>
              <span className={r.ok ? "text-sage" : "text-clay"}>{r.ok ? "Correct" : "Review"}</span>
            </li>
          ))}
        </ul>
        <div className="mt-6 grid gap-3">
          <button
            type="button"
            className="min-h-12 rounded-2xl bg-fg px-4 text-bg"
            onClick={() => {
              pending.current = [];
              waves.current = [];
              singGen.current += 1;
              setQueue(drills);
              setResults([]);
              setIndex(0);
            }}
          >
            Same set again
          </button>
          <Link to={back} className="min-h-12 rounded-2xl border border-line px-4 py-3 text-center">
            Back
          </Link>
        </div>
      </div>
    );
  }

  if (!ready || !q) return <p className="py-10 text-muted">Setting the stand…</p>;

  const meta = DRILL_MAP[q.drill];
  const level = levelOf(q.drill);
  const pianoMidis = q.read?.midis ?? q.dictate?.midis ?? [];
  const range = rangeAround(pianoMidis.length ? pianoMidis : [60, 72]);
  const playsLeft = Math.max(0, q.replays - plays);

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <Link to={back} className="inline-flex min-h-11 items-center gap-1 text-sm text-muted">
          <ChevronLeft className="size-4" />
          Back
        </Link>
        <Pips level={level} />
      </div>
      <p className="mt-3 text-sm text-muted">{heading}</p>
      <div className="mt-1 flex items-end justify-between gap-3">
        <h1 className="font-serif text-3xl">{meta.title}</h1>
        <p className="pb-1 text-sm tabular-nums text-muted">
          {index + 1}/{queue.length}
        </p>
      </div>
      <p key={index} className="rise mt-3 text-lg leading-snug">{q.prompt}</p>
      <p className="mt-2 text-sm leading-relaxed text-muted">{meta.coach}</p>

      {q.audio && q.audio.length > 0 ? (
        <button
          type="button"
          onClick={() => hear()}
          disabled={ok === null && playsLeft === 0}
          className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-full bg-fg px-5 text-bg disabled:opacity-40"
        >
          <Play className="size-4" />
          {ok === null ? (plays === 0 ? "Play" : `Play again · ${playsLeft} left`) : "Hear it again"}
        </button>
      ) : null}

      {q.sing && ok === null ? (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => void sing()}
            disabled={hearing}
            className={cn(
              "inline-flex min-h-12 items-center rounded-full border border-line px-5 transition-colors disabled:opacity-40",
              hearing && "listen",
            )}
          >
            {hearing ? "Listening…" : "Sing it"}
          </button>
          <p className="mt-2 text-sm text-muted">{singNote ?? q.sing.hint}</p>
        </div>
      ) : null}

      {q.staff ? (
        <Paper className="mt-5">
          <Staff data={q.staff} mark={cursorOn(q, "upper", walk, ok, pos, entered)} />
          {q.lower ? (
            <div className="mt-2">
              <Staff data={q.lower} mark={cursorOn(q, "lower", walk, ok, pos, entered)} />
            </div>
          ) : null}
          {q.read?.chord ? (
            <p className="mt-1 text-sm text-ink/70">
              {entered.filter((midi) => q.read!.midis.includes(midi)).length} of 2
              {misses > 0 ? ` · ${misses} miss${misses === 1 ? "" : "es"}` : ""}
            </p>
          ) : q.read ? (
            <p className="mt-1 text-sm text-ink/70">
              Note {Math.min(pos + 1, q.read.midis.length)} of {q.read.midis.length}
              {misses > 0 ? ` · ${misses} miss${misses === 1 ? "" : "es"}` : ""}
            </p>
          ) : null}
          {q.dictate && q.staff.glyphs.length === 1 ? <p className="mt-1 text-sm text-ink/70">Tonic — the line starts here.</p> : null}
        </Paper>
      ) : null}

      {q.choices ? (
        <ul className="mt-5 grid gap-2">
          {q.choices.map((choice, i) => {
            const show = ok !== null;
            const isAnswer = choice.id === q.answerId;
            const isPicked = choice.id === picked;
            return (
              <li key={choice.id}>
                <button
                  type="button"
                  disabled={ok !== null}
                  onClick={() => choose(choice.id)}
                  className={cn(
                    "flex min-h-12 w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors duration-200",
                    show && isAnswer && "border-sage bg-sage-dim",
                    show && isPicked && !isAnswer && "miss-nudge border-clay text-clay",
                    !show && "border-line bg-surface",
                  )}
                >
                  <span className="w-5 text-sm tabular-nums text-muted">{i + 1}</span>
                  <span>{choice.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}

      {q.rhythm ? (
        <div className="mt-5">
          {phase === "idle" ? (
            <button type="button" onClick={beginRhythm} className="min-h-12 rounded-2xl bg-fg px-5 text-bg">
              Count me in
            </button>
          ) : (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                tapRhythm();
              }}
              className={cn(
                "relative flex min-h-28 w-full flex-col items-center justify-center overflow-hidden rounded-2xl border text-center transition-colors duration-200",
                phase === "tap" ? "border-sage bg-sage-dim" : "border-line bg-surface",
              )}
            >
              {phase === "count" && countNum != null ? <span key={countNum} className="beat-ring pointer-events-none absolute inset-2 rounded-xl border border-sage" /> : null}
              <span
                key={phase === "count" ? `c-${countNum}` : `t-${tapCount}`}
                className={cn("font-serif text-4xl tabular-nums", phase === "count" ? "ictus" : "tap-pop")}
              >
                {phase === "count" ? countNum ?? "·" : tapCount}
              </span>
              <span className="mt-1 text-sm text-muted">
                {phase === "count" ? "Count-in" : phase === "tap" ? "Tap the notes" : "Bar closed"}
              </span>
            </button>
          )}
          {marks ? (
            <p className="mt-3 text-sm leading-relaxed text-muted">
              {marks.map((m, i) => (m.ok ? `Note ${i + 1} in time` : Math.abs(m.delta) >= 2 ? `Note ${i + 1} missed` : `Note ${i + 1} ${m.delta > 0 ? "late" : "early"}`)).join(" · ")}
              {tapCount !== marks.length ? ` · you tapped ${tapCount}, the bar has ${marks.length} notes` : ""}
            </p>
          ) : null}
        </div>
      ) : null}

      {q.dictate ? (
        <div className="mt-5">
          <div className="flex flex-wrap gap-2">
            {q.dictate.midis.map((_, i) => (
              <span
                key={i}
                className={cn(
                  "grid h-11 min-w-11 place-items-center rounded-xl border px-2 text-sm tabular-nums",
                  entered[i] != null ? "rise border-line bg-surface" : "border-dashed border-line text-muted",
                )}
              >
                {entered[i] != null ? midiName(entered[i]) : i + 1}
              </span>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setNotes(enteredRef.current.slice(0, -1))}
              disabled={!entered.length || ok !== null}
              className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-line px-3 disabled:opacity-40"
            >
              <Undo2 className="size-4" />
              Undo
            </button>
            <button
              type="button"
              onClick={submitDictation}
              disabled={ok !== null || entered.length !== q.dictate.midis.length}
              className="min-h-11 rounded-xl bg-fg px-4 text-bg disabled:opacity-40"
            >
              Check
            </button>
          </div>
          <p className="mt-2 text-sm text-muted">
            {q.dictate.match === "pc" ? "Any octave counts." : "Match the octave you hear."}
          </p>
        </div>
      ) : null}

      {q.read || q.dictate ? (
        <div className="mt-4">
          <Piano from={range.from} to={range.to} onKey={onPiano} active={lastGood != null ? [lastGood] : entered.slice(-1)} wrong={wrongMidi} />
          <p className="mt-2 text-sm text-muted">A S D F G H J K play the white keys. W E T Y U play the black keys.</p>
          {q.read && ok === null && misses > 0 ? (
            <button type="button" onClick={skipNote} className="mt-3 text-sm text-muted underline-offset-2">
              Skip this note
            </button>
          ) : null}
        </div>
      ) : null}

      {ok !== null ? (
        <div className={cn("rise mt-5 rounded-2xl border px-4 py-4", ok ? "border-sage" : "border-clay")}>
          <p className={cn("text-sm", ok ? "text-sage" : "text-clay")}>{ok ? "Correct" : "Not yet"}</p>
          <p className="mt-2 leading-relaxed">{q.explain}</p>
          {q.read ? (
            <button
              type="button"
              className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm text-muted"
              onClick={hearLine}
            >
              <Play className="size-4" />
              Hear the line
            </button>
          ) : null}
          <button type="button" onClick={() => setIndex((n) => n + 1)} className="mt-4 min-h-12 w-full rounded-2xl bg-fg text-bg">
            {index + 1 === queue.length ? "Finish" : "Next"}
          </button>
        </div>
      ) : null}

      {queue.length > 1 && ok === null ? (
        <button
          type="button"
          className="mt-6 inline-flex items-center gap-1 text-sm text-muted"
          onClick={() => {
            finish(false);
          }}
        >
          I don’t know
        </button>
      ) : null}
    </div>
  );
}

function cursorOn(
  q: Question,
  which: "upper" | "lower",
  walk: number | null,
  ok: boolean | null,
  pos: number,
  entered: number[],
): number | undefined {
  if (!q.read) return undefined;
  const glyphs = (which === "lower" ? q.lower : q.staff)?.glyphs.length ?? 1;
  if (q.read.chord) {
    if (walk != null) return (which === "upper" ? walk === 0 : walk === 1) ? 0 : undefined;
    if (ok !== null) return undefined;
    const midi = which === "upper" ? q.read.midis[0] : q.read.midis[1];
    return midi != null && !entered.includes(midi) ? 0 : undefined;
  }
  if (which === "lower") return undefined;
  if (walk != null) return Math.min(walk, glyphs - 1);
  if (ok !== null) return undefined;
  return Math.min(pos, glyphs - 1);
}

function midiName(midi: number) {
  const names = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  const pc = ((midi % 12) + 12) % 12;
  return `${names[pc]}${Math.floor(midi / 12) - 1}`;
}

const WHITE_ROW = "asdfghjkl;";
const BLACK_ROW: Record<string, number> = { w: 0, e: 1, t: 3, y: 4, u: 5, o: 7, p: 8 };

function isBlackKey(midi: number) {
  return [1, 3, 6, 8, 10].includes(((midi % 12) + 12) % 12);
}

function midiForKeyboard(key: string, from: number): number | null {
  const k = key.length === 1 ? key.toLowerCase() : "";
  if (!k) return null;
  let start = from;
  while (isBlackKey(start)) start += 1;
  const whiteAt = (n: number) => {
    let midi = start;
    let seen = 0;
    while (seen < n) {
      midi += 1;
      if (!isBlackKey(midi)) seen += 1;
      if (midi > 108) return null;
    }
    return midi;
  };
  if (WHITE_ROW.includes(k)) {
    const midi = whiteAt(WHITE_ROW.indexOf(k));
    return midi != null && midi <= 96 ? midi : null;
  }
  const whiteIndex = BLACK_ROW[k];
  if (whiteIndex == null) return null;
  const base = whiteAt(whiteIndex);
  if (base == null) return null;
  const black = base + 1;
  return isBlackKey(black) && black <= 96 ? black : null;
}
