import type { DrillId } from "@/lib/music/catalog";
import {
  CHORD_KINDS,
  FORMULAS,
  INTERVALS,
  KEYS,
  ROMAN_MAJOR,
  ROMAN_MINOR,
  SCALE_LABEL,
  SOLFEGE_MAJOR,
  SOLFEGE_MINOR,
  buildScale,
  keyByFifths,
  majorTriad,
  minorTriad,
  parseNote,
  pcOf,
  signatureSummary,
  spellLabel,
  spellLine,
  spelledToMidi,
  tertian,
  transposeBy,
  type ChordKindId,
  type Clef,
  type Dur,
  type Glyph,
  type KeyInfo,
  type ScaleKind,
  type Spelled,
  type StaffData,
} from "@/lib/music/theory";
import type { Tone } from "@/lib/music/audio";

export type Choice = { id: string; label: string };

export type RhythmEvent = { dur: Dur; len: number; beam?: number; rest?: boolean };

export type Question = {
  drill: DrillId;
  prompt: string;
  coach?: string;
  staff?: StaffData;
  audio?: Tone[];
  replays: number;
  choices?: Choice[];
  answerId?: string;
  dictate?: { midis: number[]; match: "midi" | "pc" };
  read?: { midis: number[]; chord?: boolean };
  /** Bass staff under the treble staff, for outer voices. */
  lower?: StaffData;
  /** Pitch the singer should match. Graded by pitch class, any octave. */
  sing?: { midi: number; hint: string };
  rhythm?: {
    bpm: number;
    countIn: number;
    /** Beat lengths per click. 1 in simple meter, 3 in 6/8 so the count is in two. */
    pulse: number;
    events: RhythmEvent[];
    time: [number, number];
  };
  explain: string;
};

function rnd<T>(arr: readonly T[]): T {
  if (!arr.length) throw new Error("Empty pool");
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function uid(label: string): Choice {
  return { id: label, label };
}

function asChoices(correct: string, pool: string[], n = 4): { choices: Choice[]; answerId: string } {
  const rest = shuffle([...new Set(pool.filter((p) => p && p !== correct))]).slice(0, n - 1);
  const labels = shuffle([correct, ...rest]).slice(0, Math.max(2, rest.length + 1));
  if (!labels.includes(correct)) labels[0] = correct;
  return { choices: labels.map(uid), answerId: correct };
}

function keysWithin(maxFifths: number): KeyInfo[] {
  return KEYS.filter((k) => Math.abs(k.fifths) <= maxFifths && Math.abs(k.fifths) !== 7);
}

function tonicOf(key: KeyInfo, octave: number, minor = false): Spelled {
  return parseNote(`${minor ? key.minorSpelling : key.majorSpelling}${octave}`);
}

const LETTER_ONLY = ["C", "D", "E", "F", "G", "A", "B"];

function noteGlyph(p: Spelled, dur: Dur = "q", beam?: number): Glyph {
  return { pitches: [p], dur, beam };
}

export function makeQuestion(drill: DrillId, level: number): Question {
  // Non-integers (corrupt progress) used to index banks with 1.5 and return undefined.
  const lv = Math.min(6, Math.max(1, Math.round(Number(level)) || 1));
  switch (drill) {
    case "notes":
      return qNotes(lv);
    case "rhythm":
      return qRhythm(lv);
    case "sight-play":
      return qSight(lv);
    case "higher-lower":
      return qHigher(lv);
    case "degrees":
      return qDegrees(lv);
    case "intervals-ear":
      return qIntervalEar(lv);
    case "chords-ear":
      return qChordEar(lv);
    case "melody-ear":
      return qMelody(lv);
    case "progressions":
      return qProgression(lv);
    case "keys":
      return qKeys(lv);
    case "intervals-eye":
      return qIntervalEye(lv);
    case "scales":
      return qScales(lv);
    case "chords-spell":
      return qChordSpell(lv);
    case "romans":
      return qRoman(lv);
  }
}

function qNotes(level: number): Question {
  const withOctave = level >= 4;
  const chromatic = level >= 6;
  const inKey = level === 5 || level === 6;
  const clef: Clef = level === 1 || level === 2 ? "treble" : level === 3 ? "bass" : rnd(["treble", "bass"]);
  const maxF = level >= 6 ? 5 : level >= 5 ? 4 : 0;
  const key = inKey ? rnd(keysWithin(maxF)) : keyByFifths(0);
  const octave = clef === "treble" ? 4 : 3;
  const scale = buildScale(tonicOf(key, octave), FORMULAS.major);
  let note: Spelled;
  if (!inKey && clef === "treble" && level === 1) {
    note = parseNote(rnd(["C4", "D4", "E4", "F4", "G4", "A4", "B4"]));
  } else if (!inKey && clef === "treble" && level === 2) {
    note = parseNote(rnd(["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5", "D5", "A5", "B3"]));
  } else if (!inKey && clef === "bass") {
    note = parseNote(rnd(["G2", "A2", "B2", "C3", "D3", "E3", "F3", "G3", "A3", "B3", "C4"]));
  } else {
    note = rnd(scale);
    if (chromatic && Math.random() < 0.55) {
      const sign = rnd([-1, 1] as const);
      // Stay inside a single accidental. If the scale note is already sharp,
      // a further sharp would no-op under the old clamp and the "chromatic"
      // note was secretly diatonic — flip the other way instead.
      let next = note.alter + sign;
      if (next > 1 || next < -1) next = note.alter - sign;
      if (next !== note.alter && next <= 1 && next >= -1) note = { ...note, alter: next as Spelled["alter"] };
    }
  }
  const correct = spellLabel(note, withOctave || clef === "bass");
  const pool = LETTER_ONLY.flatMap((letter) => {
    const base = `${letter}${withOctave || clef === "bass" ? note.octave : ""}`;
    return [base, `${letter}♯${withOctave || clef === "bass" ? note.octave : ""}`, `${letter}♭${withOctave || clef === "bass" ? note.octave : ""}`];
  });
  const near = [-1, 1, 2, -2].map((d) => {
    const idx = "CDEFGAB".indexOf(note.letter);
    const letter = "CDEFGAB"[(idx + d + 7) % 7];
    const oct = note.octave + (idx + d > 6 ? 1 : idx + d < 0 ? -1 : 0);
    return spellLabel({ letter: letter as Spelled["letter"], alter: 0, octave: oct }, withOctave || clef === "bass");
  });
  const { choices, answerId } = asChoices(correct, [...near, ...pool]);
  return {
    drill: "notes",
    prompt: withOctave || clef === "bass" ? "Name this note, with the octave." : "Name this note.",
    staff: { clef, fifths: inKey ? key.fifths : 0, glyphs: [noteGlyph(note, "w")] },
    replays: 0,
    choices,
    answerId,
    explain: inKey
      ? `${spellLabel(note, true)} in ${key.major} major. The signature’s accidentals apply even when they are not reprinted on the note.`
      : `${spellLabel(note, true)} on the ${clef} staff. ${clef === "treble" ? "Treble’s middle line is B4." : "Bass’s middle line is D3."}`,
  };
}

const RHYTHM_BANK: { level: number; time: [number, number]; events: RhythmEvent[]; bpm: number }[] = [
  { level: 1, time: [4, 4], bpm: 72, events: [{ dur: "q", len: 1 }, { dur: "q", len: 1 }, { dur: "q", len: 1 }, { dur: "q", len: 1 }] },
  { level: 1, time: [4, 4], bpm: 72, events: [{ dur: "h", len: 2 }, { dur: "q", len: 1 }, { dur: "q", len: 1 }] },
  { level: 1, time: [4, 4], bpm: 72, events: [{ dur: "h", len: 2 }, { dur: "h", len: 2 }] },
  { level: 1, time: [4, 4], bpm: 66, events: [{ dur: "w", len: 4 }] },
  { level: 2, time: [4, 4], bpm: 76, events: [{ dur: "q", len: 1 }, { dur: "q", len: 1 }, { dur: "e", len: 0.5, beam: 1 }, { dur: "e", len: 0.5, beam: 1 }, { dur: "q", len: 1 }] },
  { level: 2, time: [4, 4], bpm: 76, events: [{ dur: "e", len: 0.5, beam: 1 }, { dur: "e", len: 0.5, beam: 1 }, { dur: "q", len: 1 }, { dur: "h", len: 2 }] },
  { level: 2, time: [3, 4], bpm: 76, events: [{ dur: "q", len: 1 }, { dur: "q", len: 1 }, { dur: "q", len: 1 }] },
  { level: 3, time: [4, 4], bpm: 80, events: [{ dur: "e", len: 0.5, beam: 1 }, { dur: "e", len: 0.5, beam: 1 }, { dur: "e", len: 0.5, beam: 2 }, { dur: "e", len: 0.5, beam: 2 }, { dur: "h", len: 2 }] },
  { level: 3, time: [4, 4], bpm: 80, events: [{ dur: "q", len: 1 }, { dur: "e", len: 0.5, beam: 1 }, { dur: "e", len: 0.5, beam: 1 }, { dur: "q", len: 1 }, { dur: "q", len: 1, rest: true }] },
  { level: 3, time: [3, 4], bpm: 80, events: [{ dur: "e", len: 0.5, beam: 1 }, { dur: "e", len: 0.5, beam: 1 }, { dur: "q", len: 1 }, { dur: "q", len: 1 }] },
  { level: 4, time: [4, 4], bpm: 84, events: [{ dur: "s", len: 0.25, beam: 1 }, { dur: "s", len: 0.25, beam: 1 }, { dur: "s", len: 0.25, beam: 1 }, { dur: "s", len: 0.25, beam: 1 }, { dur: "q", len: 1 }, { dur: "h", len: 2 }] },
  // 6/8 is two dotted-quarter beats. Eighths beam in threes, one beam per beat.
  { level: 4, time: [6, 8], bpm: 126, events: [{ dur: "e", len: 1, beam: 1 }, { dur: "e", len: 1, beam: 1 }, { dur: "e", len: 1, beam: 1 }, { dur: "e", len: 1, beam: 2 }, { dur: "e", len: 1, beam: 2 }, { dur: "e", len: 1, beam: 2 }] },
  { level: 5, time: [6, 8], bpm: 138, events: [{ dur: "q", len: 2 }, { dur: "e", len: 1 }, { dur: "e", len: 1, beam: 1 }, { dur: "e", len: 1, beam: 1 }, { dur: "e", len: 1, beam: 1 }] },
  // Eighths on either side of a quarter must not share a beam id — the staff
  // would draw one beam across the quarter.
  { level: 5, time: [4, 4], bpm: 88, events: [{ dur: "e", len: 0.5 }, { dur: "q", len: 1 }, { dur: "e", len: 0.5 }, { dur: "q", len: 1 }, { dur: "q", len: 1 }] },
  { level: 6, time: [4, 4], bpm: 92, events: [{ dur: "e", len: 0.5 }, { dur: "q", len: 1 }, { dur: "e", len: 0.5, beam: 1 }, { dur: "e", len: 0.5, beam: 1 }, { dur: "e", len: 0.5, beam: 1 }, { dur: "q", len: 1 }] },
  { level: 6, time: [6, 8], bpm: 150, events: [{ dur: "e", len: 1, beam: 1 }, { dur: "e", len: 1, beam: 1 }, { dur: "e", len: 1, beam: 1 }, { dur: "q", len: 2 }, { dur: "e", len: 1 }] },
];

function qRhythm(level: number): Question {
  const bank = RHYTHM_BANK.filter((r) => r.level === level || (level > 4 && r.level >= level - 1 && r.level <= level));
  const row = rnd(bank.length ? bank : RHYTHM_BANK.filter((r) => r.level === 1));
  const glyphs: Glyph[] = row.events.map((e) =>
    e.rest
      ? { pitches: [], dur: e.dur, rest: true, beam: e.beam }
      : { pitches: [parseNote("B4")], dur: e.dur, beam: e.beam },
  );
  const names = row.events.map((e) => (e.rest ? `${e.dur} rest` : e.dur)).join(" ");
  const compound = row.time[0] === 6 && row.time[1] === 8;
  return {
    drill: "rhythm",
    prompt: compound
      ? "Tap every note onset. 6/8, counted in two."
      : `Tap every note onset. ${row.time[0]}/${row.time[1]}, after a one-bar count-in.`,
    staff: { clef: "treble", fifths: 0, time: row.time, glyphs },
    replays: 0,
    rhythm: {
      bpm: row.bpm,
      countIn: compound ? 2 : row.time[0],
      pulse: compound ? 3 : 1,
      events: row.events,
      time: row.time,
    },
    explain: compound
      ? `The bar was ${names}. 6/8 is two beats, and the eighths are beamed in threes. Rests take time and do not get a tap.`
      : `The bar was ${names}. Rests take time and do not get a tap. The click is the grid, not the rhythm.`,
  };
}

function stepwise(prev: Spelled, pool: Spelled[]): Spelled {
  const i = pool.findIndex((p) => p.letter === prev.letter && p.octave === prev.octave && p.alter === prev.alter);
  const from = i < 0 ? 0 : i;
  const options = pool.filter((_, idx) => Math.abs(idx - from) > 0 && Math.abs(idx - from) <= 2);
  return rnd(options.length ? options : pool);
}

function qOuters(level: number): Question {
  const key = rnd(keysWithin(level >= 5 ? 4 : 2));
  const soprano = buildScale(tonicOf(key, 4), FORMULAS.major);
  const bass = buildScale(tonicOf(key, 3), FORMULAS.major);
  const s = rnd([soprano[0], soprano[2], soprano[4], { ...soprano[0], octave: soprano[0].octave + 1 }]);
  const b = rnd([bass[0], bass[4]]);
  return {
    drill: "sight-play",
    prompt: `Play the bass and the soprano in ${key.major} major. Either note first.`,
    staff: { clef: "treble", fifths: key.fifths, glyphs: [noteGlyph(s, "w")] },
    lower: { clef: "bass", fifths: key.fifths, glyphs: [noteGlyph(b, "w")] },
    replays: 0,
    read: { midis: [spelledToMidi(s), spelledToMidi(b)], chord: true },
    explain: `Soprano ${spellLabel(s, true)}, bass ${spellLabel(b, true)}. Follow the outer voices; the notes between them can wait.`,
  };
}

function qSight(level: number): Question {
  // Outer voices arrive once a single line is reliable, not on the first day.
  if (level >= 4 && Math.random() < 0.4) return qOuters(level);
  const clef: Clef = level >= 5 && Math.random() < 0.45 ? "bass" : "treble";
  const maxF = [0, 1, 2, 3, 4, 5][level - 1];
  const key = rnd(keysWithin(maxF));
  const octave = clef === "bass" ? 3 : 4;
  const scale = buildScale(tonicOf(key, octave), FORMULAS.major);
  const upper = { ...scale[0], octave: scale[0].octave + 1 };
  const full = [...scale, upper];
  const pool = level === 1 ? [full[0], full[2], full[4]] : level === 2 ? full.filter((_, i) => i !== 6) : full;
  const len = [3, 4, 4, 5, 6, 7][level - 1];
  const notes: Spelled[] = [];
  let prev = pool[0];
  for (let i = 0; i < len; i++) {
    prev = i === 0 && level <= 3 ? pool[0] : stepwise(prev, pool);
    notes.push(prev);
  }
  const glyphs: Glyph[] = notes.map((p) => noteGlyph(p, "q"));
  return {
    drill: "sight-play",
    prompt: `Play this line in ${key.major} major. No listening until you finish.`,
    staff: { clef, fifths: key.fifths, glyphs },
    replays: 0,
    read: { midis: notes.map(spelledToMidi) },
    explain: `${key.major} major: ${spellLine(notes)}. ${level <= 2 ? "It starts on the tonic." : "Check the signature before the first accidental you think you see."}`,
  };
}

function qHigher(level: number): Question {
  const root = 60 + rnd([0, 2, 4, 5, 7, -2, -5]);
  const gaps = level === 1 ? [7, 12, 5] : level === 2 ? [3, 4, 7, 12] : level === 3 ? [1, 2, 3, 4, 0] : [0, 1, 2, 3, 4];
  const gap = rnd(gaps);
  const dir = gap === 0 ? 0 : rnd([-1, 1]);
  const second = root + dir * gap;
  const answer = dir > 0 ? "Higher" : dir < 0 ? "Lower" : "Same";
  const pool = level >= 3 ? ["Higher", "Lower", "Same"] : ["Higher", "Lower"];
  return {
    drill: "higher-lower",
    prompt: "The second pitch is…",
    audio: [
      { midi: root, at: 0, dur: 0.55 },
      { midi: second, at: 0.7, dur: 0.7 },
    ],
    replays: level >= 5 ? 2 : 4,
    ...asChoices(answer, pool, pool.length),
    explain:
      dir === 0
        ? "Same pitch both times. When the interval shrinks to a unison, ‘same’ is the honest answer."
        : `It moved ${dir > 0 ? "up" : "down"} by ${gap} semitone${gap === 1 ? "" : "s"}. Hum the first note and keep it in your ear while the second arrives.`,
  };
}

function qDegrees(level: number): Question {
  const minor = level >= 6;
  const key = rnd(keysWithin(level >= 4 ? 3 : 1));
  const tonic = tonicOf(key, 4, minor);
  const formula = minor ? FORMULAS.harmonic : FORMULAS.major;
  const scale = buildScale(tonic, formula);
  const solfege = minor ? SOLFEGE_MINOR : SOLFEGE_MAJOR;
  const allowed = level === 1 ? [0, 2, 4] : level === 2 ? [0, 1, 2, 4, 5] : [0, 1, 2, 3, 4, 5, 6];
  const degree = rnd(allowed);
  const target = scale[degree];
  const tonicMidi = spelledToMidi(tonic);
  const fifth = spelledToMidi(scale[4]);
  const audio: Tone[] =
    level >= 4
      ? [
          { midi: tonicMidi, at: 0, dur: 0.7 },
          { midi: spelledToMidi(target), at: 1.15, dur: 0.85 },
        ]
      : [
          { midi: tonicMidi, at: 0, dur: 0.4 },
          { midi: fifth, at: 0.45, dur: 0.4 },
          { midi: tonicMidi, at: 0.9, dur: 0.5 },
          { midi: spelledToMidi(target), at: 1.8, dur: 0.8 },
        ];
  const correct = solfege[degree];
  const pool = allowed.map((d) => solfege[d]);
  return {
    drill: "degrees",
    prompt: minor
      ? `Tonic is ${spellLabel(tonic)}. Harmonic minor — name the degree.`
      : `Tonic is ${spellLabel(tonic)}. Name the degree you hear after it.`,
    audio,
    replays: level >= 5 ? 2 : 4,
    sing: { midi: spelledToMidi(target), hint: "Or sing the degree. Any octave counts." },
    ...asChoices(correct, pool, Math.min(4, pool.length)),
    explain: `${correct} is degree ${degree + 1} of ${minor ? `${key.minor} harmonic minor` : `${key.major} major`} — ${spellLabel(target, true)}. ${
      minor && degree === 6 ? "Harmonic minor raises Ti so the leading tone is a half step under the tonic." : "Sing the scale from Do until the pitch matches."
    }`,
  };
}

function intervalPool(level: number) {
  if (level === 1) return INTERVALS.filter((i) => ["m2", "M2", "M3", "P5", "P8"].includes(i.short));
  if (level === 2) return INTERVALS.filter((i) => ["m2", "M2", "m3", "M3", "P4", "P5", "P8"].includes(i.short));
  if (level === 3) return INTERVALS.filter((i) => !["A4", "d5"].includes(i.short));
  return INTERVALS;
}

function qIntervalEar(level: number): Question {
  const spec = rnd(intervalPool(level));
  const down = level >= 4 && Math.random() < 0.45;
  const bottom = parseNote(rnd(["C4", "D4", "E4", "F4", "G4", "A4", "Bb3", "Eb4"]));
  const top = transposeBy(bottom, spec.semi, spec.steps);
  const first = down ? top : bottom;
  const second = down ? bottom : top;
  const correct = spec.long;
  const { choices, answerId } = asChoices(
    correct,
    intervalPool(Math.max(level, 2)).map((i) => i.long),
  );
  return {
    drill: "intervals-ear",
    prompt: down ? "Name the descending interval." : "Name the ascending interval.",
    audio: [
      { midi: spelledToMidi(first), at: 0, dur: 0.55 },
      { midi: spelledToMidi(second), at: 0.65, dur: 0.75 },
    ],
    replays: level >= 5 ? 2 : 4,
    sing: { midi: spelledToMidi(second), hint: "Or sing the second note. Any octave counts." },
    choices,
    answerId,
    explain: `${spellLabel(bottom, true)} up to ${spellLabel(top, true)} is a ${spec.long} (${spec.semi} semitones${down ? ", played downward" : ""}). Size comes from the letters, quality from the semitones.`,
  };
}

function chordPool(level: number): ChordKindId[] {
  if (level === 1) return ["maj", "min"];
  if (level === 2) return ["maj", "min", "dim"];
  if (level === 3) return ["maj", "min", "dim", "aug"];
  if (level === 4) return ["maj", "min", "dom7", "maj7"];
  if (level === 5) return ["maj", "min", "dim", "aug", "dom7", "min7"];
  return ["maj", "min", "dim", "aug", "dom7", "maj7", "min7", "half"];
}

function qChordEar(level: number): Question {
  const ids = chordPool(level);
  const id = rnd(ids);
  const kind = CHORD_KINDS.find((c) => c.id === id)!;
  const root = rnd([48, 50, 52, 53, 55, 57]);
  const broken = level <= 2;
  const audio: Tone[] = [];
  if (broken) {
    kind.semis.forEach((s, i) => audio.push({ midi: root + s, at: i * 0.28, dur: 0.32 }));
    kind.semis.forEach((s) => audio.push({ midi: root + s, at: kind.semis.length * 0.28 + 0.25, dur: 1.1 }));
  } else {
    kind.semis.forEach((s) => audio.push({ midi: root + s, at: 0, dur: 1.25 }));
  }
  const correct = kind.name;
  return {
    drill: "chords-ear",
    prompt: broken ? "Arpeggio, then the chord together. What quality?" : "What chord quality is this?",
    audio,
    replays: level >= 5 ? 2 : 4,
    ...asChoices(
      correct,
      ids.map((id) => CHORD_KINDS.find((c) => c.id === id)!.name),
    ),
    explain: `${correct}. Root on ${["C", "D", "E", "F", "G", "A"][[48, 50, 52, 53, 55, 57].indexOf(root)]}. The third tells major from minor; the fifth tells diminished from augmented; a seventh sits a step under the octave.`,
  };
}

function qMelody(level: number): Question {
  const key = rnd(keysWithin(level >= 4 ? 3 : 1));
  const scale = [...buildScale(tonicOf(key, 4), FORMULAS.major)];
  scale.push({ ...scale[0], octave: scale[0].octave + 1 });
  const pool = level <= 2 ? [scale[0], scale[2], scale[4], scale[7]] : scale;
  const len = [3, 3, 4, 4, 5, 6][level - 1];
  const notes: Spelled[] = [pool[0]];
  for (let i = 1; i < len; i++) notes.push(stepwise(notes[i - 1], pool));
  const midis = notes.map(spelledToMidi);
  const audio: Tone[] = midis.map((midi, i) => ({ midi, at: i * 0.55, dur: 0.48 }));
  return {
    drill: "melody-ear",
    prompt: `${len} notes in ${key.major} major. ${level <= 2 ? "It starts on Do. " : ""}Play them back.`,
    audio,
    replays: level >= 5 ? 2 : 4,
    staff: level <= 2 ? { clef: "treble", fifths: key.fifths, glyphs: [noteGlyph(notes[0], "w")] } : undefined,
    dictate: { midis, match: level >= 4 ? "midi" : "pc" },
    explain: `The line was ${spellLine(notes)} in ${key.major}. ${level < 4 ? "Any octave counted, as long as the pitch classes were right." : "This level asks for the written octave."}`,
  };
}

type Prog = {
  label: string;
  degrees: number[];
  minor?: boolean;
  level: number;
  explain: string;
  special?: "V/V";
};

const PROGS: Prog[] = [
  { label: "I–IV–V–I", degrees: [0, 3, 4, 0], level: 1, explain: "Tonic, subdominant, dominant, tonic. The authentic cadence at the end is the full stop." },
  { label: "I–V–I–V", degrees: [0, 4, 0, 4], level: 1, explain: "It keeps turning around the dominant and finishes on V — a half cadence." },
  { label: "I–IV–I–V", degrees: [0, 3, 0, 4], level: 2, explain: "The subdominant visits and leaves, and the phrase still stops on V." },
  { label: "I–vi–IV–V", degrees: [0, 5, 3, 4], level: 2, explain: "The relative minor colors the second chord, then IV–V points back toward home without arriving." },
  { label: "I–V–vi–IV", degrees: [0, 4, 5, 3], level: 3, explain: "Dominant, then a deceptive lean onto vi, then IV. The bass is the tell." },
  { label: "ii–V–I–I", degrees: [1, 4, 0, 0], level: 3, explain: "A pre-dominant ii, a dominant, and a tonic that stays. The basic phrase model." },
  { label: "I–vi–ii–V", degrees: [0, 5, 1, 4], level: 4, explain: "A circle-of-fifths fragment ending on V, ready for a tonic that never comes." },
  { label: "I–IV–V–vi", degrees: [0, 3, 4, 5], level: 4, explain: "V resolves to vi instead of I. That is a deceptive cadence." },
  { label: "i–iv–V–i", degrees: [0, 3, 4, 0], minor: true, level: 5, explain: "Minor tonic and subdominant, then a major dominant — the raised leading tone — and home." },
  { label: "i–VI–III–VII", degrees: [0, 5, 2, 6], minor: true, level: 5, explain: "Natural-minor cousins: VI and III are major, and VII here is the major chord on the lowered 7th." },
  { label: "ii–V–I–vi", degrees: [1, 4, 0, 5], level: 6, explain: "The cadence lands, then slips to vi. Arrival, then a color." },
  { label: "I–V/V–V–I", degrees: [0, 4, 4, 0], level: 6, special: "V/V", explain: "The second chord is a major triad on degree 2 — V of V — tonicizing the dominant for a moment before the real V–I." },
];

function progressionChords(key: KeyInfo, prog: Prog): Spelled[][] {
  if (prog.minor && prog.label.startsWith("i–VI")) {
    const tonic = tonicOf(key, 3, true);
    const natural = buildScale(tonic, FORMULAS.natural);
    return prog.degrees.map((d) => tertian(natural, d, 3));
  }
  if (prog.special === "V/V") {
    const tonic = tonicOf(key, 3);
    const I = majorTriad(tonic, 0);
    const V = majorTriad(tonic, 4);
    const vvRoot = transposeBy(V[0], 7, 4);
    const VV = [vvRoot, transposeBy(vvRoot, 4, 2), transposeBy(vvRoot, 7, 4)];
    return [I, VV, V, I];
  }
  const tonic = tonicOf(key, 3, !!prog.minor);
  return prog.degrees.map((d) => (prog.minor ? minorTriad(tonic, d) : majorTriad(tonic, d)));
}

const CADENCES: { label: string; degrees: number[]; level: number; explain: string }[] = [
  { label: "Authentic", degrees: [4, 0], level: 1, explain: "V to I. The dominant falls to the tonic — a full stop." },
  { label: "Half", degrees: [0, 4], level: 1, explain: "The phrase stops on V. It asks a question instead of answering it." },
  { label: "Plagal", degrees: [3, 0], level: 2, explain: "IV to I, with no dominant. The amen cadence." },
  { label: "Deceptive", degrees: [4, 5], level: 2, explain: "V goes to vi, not I. The ear expected home and got the relative minor." },
];

function qProgression(level: number): Question {
  // Name the two-chord cadence before asking for a four-chord roman string.
  if (level <= 2) {
    const eligible = CADENCES.filter((c) => c.level <= level);
    const cad = rnd(eligible);
    const key = rnd(keysWithin(1));
    const tonic = tonicOf(key, 3);
    const chords = cad.degrees.map((d) => majorTriad(tonic, d));
    const audio: Tone[] = [];
    chords.forEach((chord, i) => {
      const at = i * 0.95;
      chord.forEach((p) => audio.push({ midi: spelledToMidi(p), at, dur: 0.9 }));
      audio.push({ midi: spelledToMidi(chord[0]) - 12, at, dur: 0.9 });
    });
    return {
      drill: "progressions",
      prompt: `Two chords in ${key.major} major. Name the cadence.`,
      audio,
      replays: 3,
      ...asChoices(cad.label, eligible.map((c) => c.label), eligible.length),
      explain: `${cad.label} in ${key.major} major. ${cad.explain}`,
    };
  }
  const eligible = PROGS.filter((p) => p.level <= level);
  const prog = rnd(eligible);
  const key = rnd(keysWithin(level >= 5 ? 3 : 1));
  const chords = progressionChords(key, prog);
  const audio: Tone[] = [];
  chords.forEach((chord, i) => {
    const at = i * 0.95;
    chord.forEach((p) => audio.push({ midi: spelledToMidi(p), at, dur: 0.9 }));
    audio.push({ midi: spelledToMidi(chord[0]) - 12, at, dur: 0.9 });
  });
  const home = prog.minor ? `${key.minor} minor` : `${key.major} major`;
  const pool = eligible.map((p) => p.label);
  return {
    drill: "progressions",
    prompt: `Four chords in ${home}. Name the progression.`,
    audio,
    replays: level >= 5 ? 2 : 3,
    ...asChoices(prog.label, pool),
    explain: `${prog.label} in ${home}. ${prog.explain}`,
  };
}

function qKeys(level: number): Question {
  if (level >= 6 && Math.random() < 0.5) {
    const key = rnd(KEYS.filter((k) => Math.abs(k.fifths) <= 6));
    const correct = signatureSummary(key.fifths);
    const pool = [-2, -1, 0, 1, 2].map((d) => signatureSummary(Math.max(-7, Math.min(7, key.fifths + d))));
    return {
      drill: "keys",
      prompt: `What is the key signature of ${key.major} major?`,
      replays: 0,
      ...asChoices(correct, pool),
      explain: `${key.major} major has ${correct}. Its relative minor is ${key.minor}.`,
    };
  }
  const maxF = [1, 2, 3, 5, 6, 7][level - 1];
  const key = rnd(KEYS.filter((k) => Math.abs(k.fifths) <= maxF));
  const askMinor = level >= 4 && Math.random() < 0.45;
  const correct = askMinor ? `${key.minor} minor` : `${key.major} major`;
  const pool = KEYS.filter((k) => Math.abs(k.fifths - key.fifths) <= 2 || k.fifths === -key.fifths).map((k) =>
    askMinor ? `${k.minor} minor` : `${k.major} major`,
  );
  if (askMinor) pool.push(`${key.major} minor`, `${keyByFifths(0).minor} minor`);
  else pool.push(`${key.minor} major`);
  return {
    drill: "keys",
    prompt: askMinor ? "Which minor key uses this signature?" : "Which major key uses this signature?",
    staff: { clef: "treble", fifths: key.fifths, glyphs: [] },
    replays: 0,
    ...asChoices(correct, pool),
    explain: `${signatureSummary(key.fifths)}: ${key.major} major, relative minor ${key.minor}. ${
      key.fifths > 0 ? "The last sharp is the leading tone of the major key." : key.fifths < 0 ? "The second-to-last flat names the major key — except one flat, which is F." : "Empty signature is C major and A minor."
    }`,
  };
}

function qIntervalEye(level: number): Question {
  const spec = rnd(intervalPool(level));
  const bottom = parseNote(rnd(["C4", "D4", "E4", "F4", "G4", "A4", "B3"]));
  const top = transposeBy(bottom, spec.semi, spec.steps);
  const stacked = level >= 4 && Math.random() < 0.5;
  const glyphs: Glyph[] = stacked
    ? [{ pitches: [bottom, top], dur: "w" }]
    : [noteGlyph(bottom, "q"), noteGlyph(top, "q")];
  const correct = spec.long;
  return {
    drill: "intervals-eye",
    prompt: stacked ? "Name the harmonic interval." : "Name the interval from the first note to the second.",
    staff: { clef: "treble", fifths: 0, glyphs },
    replays: 0,
    ...asChoices(
      correct,
      INTERVALS.map((i) => i.long),
    ),
    explain: `${spellLabel(bottom)} to ${spellLabel(top)} covers ${spec.steps + 1} letters and ${spec.semi} semitones: a ${spec.long}.`,
  };
}

const SCALE_DRILLS: { kind: ScaleKind; level: number }[] = [
  { kind: "major", level: 1 },
  { kind: "major", level: 2 },
  { kind: "natural", level: 3 },
  { kind: "harmonic", level: 4 },
  { kind: "melodic", level: 5 },
  { kind: "dorian", level: 6 },
  { kind: "mixolydian", level: 6 },
  { kind: "lydian", level: 6 },
  { kind: "phrygian", level: 6 },
];

function qScales(level: number): Question {
  const exact = SCALE_DRILLS.filter((s) => (level >= 6 ? s.level === 6 : s.level === level));
  // The old filter built a review pool (major, and at level 6 the minors) and
  // then ignored it, so level 6 was modes only and major was listed twice below that.
  const review = SCALE_DRILLS.filter((s) => {
    if (s.kind === "major" && s.level === 1 && level > 1) return true;
    if (level >= 6 && (s.kind === "harmonic" || s.kind === "melodic")) return true;
    return false;
  });
  const seen = new Set<ScaleKind>();
  const eligible = [...exact, ...review].filter((s) => {
    if (seen.has(s.kind)) return false;
    seen.add(s.kind);
    return true;
  });
  const picked = rnd(eligible);
  const maxF = [0, 1, 2, 3, 4, 2][level - 1];
  const key = rnd(keysWithin(maxF));
  const minorish = picked.kind === "natural" || picked.kind === "harmonic" || picked.kind === "melodic" || picked.kind === "phrygian" || picked.kind === "dorian";
  const spelling = minorish && (picked.kind === "natural" || picked.kind === "harmonic" || picked.kind === "melodic") ? key.minorSpelling : key.majorSpelling;
  const tonic = parseNote(`${spelling}4`);
  const correctNotes = buildScale(tonic, FORMULAS[picked.kind]);
  const correct = spellLine(correctNotes);
  const wrongs = [
    spellLine(buildScale(tonic, FORMULAS.major)),
    spellLine(buildScale(tonic, FORMULAS.natural)),
    spellLine(buildScale(tonic, FORMULAS.harmonic)),
    spellLine(buildScale(tonic, FORMULAS.melodic)),
    spellLine(buildScale(tonic, FORMULAS.mixolydian)),
    spellLine(buildScale(tonic, FORMULAS.dorian)),
  ];
  const name = `${spellLabel(tonic)} ${SCALE_LABEL[picked.kind]}`;
  return {
    drill: "scales",
    prompt: `Which spelling is ${name}?`,
    replays: 0,
    ...asChoices(correct, wrongs),
    explain: `${name}: ${correct}. Letters stay in order; only accidentals change. ${
      picked.kind === "harmonic" ? "The 7th is raised." : picked.kind === "melodic" ? "Ascending, both 6 and 7 are raised." : picked.kind === "dorian" ? "Natural minor with a raised 6th." : ""
    }`,
  };
}

function rotate(chord: Spelled[], inversion: number): Spelled[] {
  const next = chord.map((p, i) => (i < inversion ? { ...p, octave: p.octave + 1 } : p));
  return [...next.slice(inversion), ...next.slice(0, inversion)];
}

function qChordSpell(level: number): Question {
  const key = rnd(keysWithin(level >= 4 ? 3 : 1));
  const degree = rnd(level <= 2 ? [0, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6]);
  const tonic = tonicOf(key, 4);
  const seventh = level >= 4;
  const scale = buildScale(tonic, FORMULAS.major);
  const rootPos = tertian(scale, degree, seventh ? 4 : 3);
  // Sevenths have a third inversion. Both branches used to be [0, 1, 2], so
  // "third inversion" existed in the name table and was never asked.
  const inversion = !seventh ? (level >= 3 ? rnd([0, 1, 2]) : 0) : level >= 5 ? rnd([0, 1, 2, 3]) : rnd([0, 1, 2]);
  const voiced = rotate(rootPos, inversion);
  const roman = ROMAN_MAJOR[degree];
  const invName = ["root position", "first inversion", "second inversion", "third inversion"][inversion];
  const correct = spellLine(voiced);
  const alts = [0, 1, 2, 3]
    .filter((i) => (seventh ? i < 4 : i < 3))
    .map((i) => spellLine(rotate(rootPos, i)));
  const parallel = spellLine(rotate(tertian(buildScale(tonic, FORMULAS.natural), degree, seventh ? 4 : 3), inversion));
  return {
    drill: "chords-spell",
    prompt: `Spell ${roman}${seventh ? "7" : ""} in ${key.major} major, ${invName}.`,
    replays: 0,
    ...asChoices(correct, [...alts, parallel, spellLine(rotate(majorTriad(tonic, (degree + 1) % 7), inversion))]),
    explain: `${roman} in ${key.major} is ${spellLine(rootPos)} in root position. ${invName[0].toUpperCase()}${invName.slice(1)} puts ${spellLabel(voiced[0])} in the bass: ${correct}.`,
  };
}

function qRoman(level: number): Question {
  if (level >= 6 && Math.random() < 0.5) {
    const key = rnd(keysWithin(2));
    const correct = "borrowed iv";
    return {
      drill: "romans",
      prompt: `In ${key.major} major, a minor triad on degree 4 is best called…`,
      replays: 0,
      ...asChoices(correct, ["IV", "ii", "vi", "V/V", "borrowed iv", "vii°"]),
      explain: `Parallel minor supplies a minor iv. In ${key.major}, that is a borrowed chord — the key has not changed, the color has.`,
    };
  }
  const minor = level >= 4 && Math.random() < 0.5;
  const key = rnd(keysWithin(level >= 3 ? 4 : 1));
  const degrees = level === 1 ? [0, 3, 4] : level === 2 ? [0, 1, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6];
  const degree = rnd(degrees);
  const tonic = tonicOf(key, 3, minor);
  const chord = minor ? minorTriad(tonic, degree) : majorTriad(tonic, degree);
  const roman = (minor ? ROMAN_MINOR : ROMAN_MAJOR)[degree];
  const pool = (minor ? ROMAN_MINOR : ROMAN_MAJOR).filter((_, i) => degrees.includes(i));
  const home = minor ? `${key.minor} minor` : `${key.major} major`;
  return {
    drill: "romans",
    prompt: `In ${home}, the chord ${spellLine(chord)} is…`,
    replays: 0,
    ...asChoices(roman, [...pool]),
    explain: `${spellLine(chord)} is built on degree ${degree + 1} of ${home}, so it is ${roman}. ${
      minor && (degree === 4 || degree === 6) ? "Minor keys raise the leading tone on V and vii°." : "Case tells you the quality: uppercase major, lowercase minor."
    }`,
  };
}

function pickWeighted(ids: DrillId[], n: number, weightOf?: (id: DrillId) => number): DrillId[] {
  const pool = [...ids];
  const out: DrillId[] = [];
  while (out.length < n && pool.length) {
    const weights = pool.map((id) => Math.max(0.2, weightOf?.(id) ?? 1));
    let roll = Math.random() * weights.reduce((sum, w) => sum + w, 0);
    let i = 0;
    for (; i < pool.length - 1; i++) {
      roll -= weights[i];
      if (roll <= 0) break;
    }
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}

export function makeRound(weightOf?: (id: DrillId) => number): DrillId[] {
  const theory = pickWeighted(["keys", "intervals-eye", "scales", "chords-spell", "romans"], 2, weightOf);
  const ear = pickWeighted(["higher-lower", "degrees", "intervals-ear", "chords-ear", "melody-ear", "progressions"], 2, weightOf);
  const sight = pickWeighted(["notes", "rhythm", "sight-play"], 2, weightOf);
  return shuffle([...theory, ...ear, ...sight]);
}

export function matchesMidi(got: number, expected: number, match: "midi" | "pc"): boolean {
  return match === "midi" ? got === expected : pcOf(got) === pcOf(expected);
}

export type TapMark = { delta: number; ok: boolean };

/** Match taps to onsets in order. A missed note must not shift every later tap onto the wrong onset. */
export function gradeRhythmTaps(expected: number[], got: number[], tol: number): { marks: TapMark[]; extra: number } {
  const marks: TapMark[] = [];
  let j = 0;
  let used = 0;
  let minGap = Infinity;
  for (let i = 1; i < expected.length; i++) minGap = Math.min(minGap, expected[i] - expected[i - 1]);
  // The old window was 2.4× tolerance. Sixteenths at a brisk tempo sit closer
  // together than that, so an on-time second note was scored as a late first note.
  const half = Number.isFinite(minGap) ? Math.max(0.04, minGap * 0.49) : 0.25;
  const pass = Math.min(Math.max(tol, 0.04), half);
  const wide = half;
  for (const at of expected) {
    while (j < got.length && got[j] < at - wide) j += 1;
    if (j < got.length && got[j] <= at + wide) {
      const delta = got[j] - at;
      marks.push({ delta, ok: Math.abs(delta) <= pass });
      j += 1;
      used += 1;
    } else {
      // Sentinel delta so the UI can say "missed" instead of "late".
      marks.push({ delta: 9, ok: false });
    }
  }
  return { marks, extra: got.length - used };
}
