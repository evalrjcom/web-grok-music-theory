import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Piano } from "@/components/piano";
import { Paper, Shell } from "@/components/shell";
import { Staff } from "@/components/staff";
import { playTones } from "@/lib/music/audio";
import { useProgress } from "@/lib/music/progress";
import {
  FORMULAS,
  INTERVALS,
  KEYS,
  buildScale,
  intervalBetween,
  parseNote,
  signatureSummary,
  spellLabel,
  spellLine,
  spelledToMidi,
  transposeBy,
  type KeyInfo,
  type Spelled,
} from "@/lib/music/theory";

export const Route = createFileRoute("/lab")({ component: LabPage });

const CIRCLE = [0, 1, 2, 3, 4, 5, 6, -5, -4, -3, -2, -1];

function LabPage() {
  const [fifths, setFifths] = useState(0);
  const [heard, setHeard] = useState<number[]>([]);
  const [resetArmed, setResetArmed] = useState(false);
  const reset = useProgress((s) => s.reset);
  const key = KEYS.find((k) => k.fifths === fifths) ?? KEYS[0];
  const last = heard.slice(-2);

  return (
    <Shell>
      <p className="text-sm tracking-widest text-muted uppercase">Lab</p>
      <h1 className="mt-2 font-serif text-4xl">Circle and interval bench</h1>
      <p className="mt-4 leading-relaxed text-muted">
        Tap a key to see its signature and relative minor. Play two notes on the bench and the interval is named from the spelling, not just the semitones.
      </p>

      <div className="mt-6">
        <Circle fifths={fifths} onPick={setFifths} />
      </div>

      <KeyCard k={key} />

      <section className="mt-10">
        <h2 className="font-serif text-2xl">Interval bench</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">The last two notes you play are measured from the lower one.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {INTERVALS.map((spec) => (
            <button
              key={spec.short}
              type="button"
              className="min-h-11 rounded-full border border-line px-3 text-sm"
              onClick={() => {
                playTones([
                  { midi: 60, at: 0, dur: 0.45 },
                  { midi: 60 + spec.semi, at: 0.5, dur: 0.55 },
                ]);
              }}
            >
              {spec.short}
            </button>
          ))}
        </div>
        <div className="mt-4">
          <Piano
            from={48}
            to={72}
            onKey={(midi) => setHeard((notes) => [...notes, midi].slice(-2))}
          />
        </div>
        <div className="mt-4 rounded-2xl border border-line px-4 py-4">
          {last.length < 2 ? (
            <p className="text-muted">Play two notes.</p>
          ) : (
            <IntervalReadout low={Math.min(last[0], last[1])} high={Math.max(last[0], last[1])} />
          )}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-2xl">From C</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="py-2 pr-3 font-normal">Name</th>
                <th className="py-2 pr-3 font-normal">Semitones</th>
                <th className="py-2 font-normal">Example</th>
              </tr>
            </thead>
            <tbody>
              {INTERVALS.map((spec) => (
                <tr key={spec.short} className="border-t border-line">
                  <td className="py-2 pr-3">{spec.long}</td>
                  <td className="py-2 pr-3 tabular-nums">{spec.semi}</td>
                  <td className="py-2">C–{spellLabel(transposeBy(parseNote("C4"), spec.semi, spec.steps))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-12">
        {resetArmed ? (
          <div className="flex flex-wrap gap-2">
            <button type="button" className="min-h-11 rounded-xl border border-clay px-4 text-clay" onClick={() => { reset(); setResetArmed(false); }}>
              Erase progress
            </button>
            <button type="button" className="min-h-11 rounded-xl border border-line px-4" onClick={() => setResetArmed(false)}>
              Keep it
            </button>
          </div>
        ) : (
          <button type="button" className="text-sm text-muted" onClick={() => setResetArmed(true)}>
            Reset progress on this desk
          </button>
        )}
      </div>
    </Shell>
  );
}

function IntervalReadout({ low, high }: { low: number; high: number }) {
  const sharp = intervalBetween(spellMidi(low, "sharp"), spellMidi(high, "sharp"));
  const flat = intervalBetween(spellMidi(low, "flat"), spellMidi(high, "flat"));
  const alt = flat.long !== sharp.long ? flat : null;
  return (
    <>
      <p className="font-serif text-3xl">{sharp.long}</p>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        {spellLabel(spellMidi(low, "sharp"), true)} to {spellLabel(spellMidi(high, "sharp"), true)} · {sharp.semitones} semitones · {sharp.size}{" "}
        {sharp.size === 1 ? "letter" : "letters"}
        {alt
          ? `. The same ${sharp.semitones} semitones are a ${alt.long} (${alt.size} letters) if spelled ${spellLabel(spellMidi(low, "flat"))}–${spellLabel(spellMidi(high, "flat"))}.`
          : ""}
      </p>
    </>
  );
}

const SHARPS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLATS = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];

function spellMidi(midi: number, prefer: "sharp" | "flat"): Spelled {
  const pc = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  return parseNote(`${(prefer === "sharp" ? SHARPS : FLATS)[pc]}${octave}`);
}

function playScale(tonic: Spelled, upKind: keyof typeof FORMULAS, downKind?: keyof typeof FORMULAS) {
  const up = buildScale(tonic, FORMULAS[upKind]);
  const top = { ...up[0], octave: up[0].octave + 1 };
  const ascending = [...up, top];
  const descending = downKind ? [...buildScale(tonic, FORMULAS[downKind])].reverse() : [];
  const line = [...ascending, ...descending];
  playTones(line.map((n, i) => ({ midi: spelledToMidi(n), at: i * 0.22, dur: 0.24 })));
  return line.length;
}

function KeyCard({ k }: { k: KeyInfo }) {
  const tonic = parseNote(`${k.majorSpelling}4`);
  const minor = parseNote(`${k.minorSpelling}4`);
  const scale = buildScale(tonic, FORMULAS.major);
  const [phrase, setPhrase] = useState<{ id: number; ms: number } | null>(null);
  function play(note: Spelled, up: keyof typeof FORMULAS, down?: keyof typeof FORMULAS) {
    const notes = playScale(note, up, down);
    setPhrase({ id: phrase ? phrase.id + 1 : 1, ms: Math.round((notes - 1) * 220 + 260) });
  }
  return (
    <section className="mt-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="font-serif text-3xl">{k.major} major</h2>
          <p className="mt-1 text-sm text-muted">
            Relative minor {k.minor} · {signatureSummary(k.fifths)}
          </p>
        </div>
      </div>
      <Paper className="mt-4">
        <Staff data={{ clef: "treble", fifths: k.fifths, glyphs: [] }} caption={`${k.major} major — ${spellLine(scale)}`} />
      </Paper>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="min-h-11 rounded-xl bg-fg px-4 text-sm text-bg" onClick={() => play(tonic, "major")}>
          Major
        </button>
        <button type="button" className="min-h-11 rounded-xl border border-line px-4 text-sm" onClick={() => play(minor, "natural")}>
          Natural minor
        </button>
        <button type="button" className="min-h-11 rounded-xl border border-line px-4 text-sm" onClick={() => play(minor, "harmonic", "harmonic")}>
          Harmonic, up and down
        </button>
        <button type="button" className="min-h-11 rounded-xl border border-line px-4 text-sm" onClick={() => play(minor, "melodic", "natural")}>
          Melodic, up and down
        </button>
      </div>
      <div className="mt-3 h-px overflow-hidden bg-line">
        {phrase ? <div key={phrase.id} className="travel h-px bg-sage" style={{ animationDuration: `${phrase.ms}ms` }} /> : null}
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Melodic minor raises 6 and 7 on the way up and lowers them on the way down. Harmonic minor keeps the raised leading tone both ways.
      </p>
    </section>
  );
}

function Circle({ fifths, onPick }: { fifths: number; onPick: (fifths: number) => void }) {
  const cx = 150;
  const cy = 150;
  const outer = 112;
  const inner = 70;
  return (
    <svg viewBox="0 0 300 300" className="mx-auto w-full max-w-sm" role="img" aria-label="Circle of fifths">
      <circle cx={cx} cy={cy} r={outer} fill="none" stroke="currentColor" className="text-line" />
      <circle cx={cx} cy={cy} r={inner} fill="none" stroke="currentColor" className="text-line" />
      {CIRCLE.map((f, i) => {
        const key = KEYS.find((k) => k.fifths === f)!;
        const angle = ((-90 + i * 30) * Math.PI) / 180;
        const major = [Math.round(cx + outer * Math.cos(angle)), Math.round(cy + outer * Math.sin(angle))];
        const minor = [Math.round(cx + inner * Math.cos(angle)), Math.round(cy + inner * Math.sin(angle))];
        const on = f === fifths;
        return (
          <g key={f} onClick={() => onPick(f)} className="cursor-pointer">
            <circle
              cx={major[0]}
              cy={major[1]}
              r={27}
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              className={`text-sage transition-opacity duration-200 ${on ? "opacity-100" : "opacity-0"}`}
            />
            <circle cx={major[0]} cy={major[1]} r={22} className={on ? "fill-sage" : "fill-surface"} />
            <text x={major[0]} y={major[1] + 4} textAnchor="middle" fontSize="12" className={on ? "fill-bg" : "fill-fg"}>
              {key.major}
            </text>
            <text x={minor[0]} y={minor[1] + 3} textAnchor="middle" fontSize="10" className="fill-muted">
              {key.minor}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
