export const LETTERS = ["C", "D", "E", "F", "G", "A", "B"] as const;
export type Letter = (typeof LETTERS)[number];

export const SHARP_ORDER: Letter[] = ["F", "C", "G", "D", "A", "E", "B"];
export const FLAT_ORDER: Letter[] = ["B", "E", "A", "D", "G", "C", "F"];

const PC_NATURAL: Record<Letter, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

export type Alter = -2 | -1 | 0 | 1 | 2;

export type Spelled = {
  letter: Letter;
  alter: Alter;
  octave: number;
};

export type Clef = "treble" | "bass";
export type Dur = "w" | "h" | "q" | "e" | "s";

export type Glyph = {
  pitches: Spelled[];
  dur: Dur;
  rest?: boolean;
  beam?: number;
};

export type StaffData = {
  clef: Clef;
  fifths: number;
  time?: [number, number];
  glyphs: Glyph[];
};

export type ScaleKind =
  | "major"
  | "natural"
  | "harmonic"
  | "melodic"
  | "dorian"
  | "phrygian"
  | "lydian"
  | "mixolydian"
  | "locrian";

export const FORMULAS: Record<ScaleKind, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  natural: [0, 2, 3, 5, 7, 8, 10],
  harmonic: [0, 2, 3, 5, 7, 8, 11],
  melodic: [0, 2, 3, 5, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  locrian: [0, 1, 3, 5, 6, 8, 10],
};

export const SCALE_LABEL: Record<ScaleKind, string> = {
  major: "major",
  natural: "natural minor",
  harmonic: "harmonic minor",
  melodic: "melodic minor",
  dorian: "Dorian",
  phrygian: "Phrygian",
  lydian: "Lydian",
  mixolydian: "Mixolydian",
  locrian: "Locrian",
};

export type KeyInfo = {
  fifths: number;
  major: string;
  minor: string;
  majorSpelling: string;
  minorSpelling: string;
};

export const KEYS: KeyInfo[] = [
  { fifths: 0, major: "C", minor: "A", majorSpelling: "C", minorSpelling: "A" },
  { fifths: 1, major: "G", minor: "E", majorSpelling: "G", minorSpelling: "E" },
  { fifths: 2, major: "D", minor: "B", majorSpelling: "D", minorSpelling: "B" },
  { fifths: 3, major: "A", minor: "F♯", majorSpelling: "A", minorSpelling: "F#" },
  { fifths: 4, major: "E", minor: "C♯", majorSpelling: "E", minorSpelling: "C#" },
  { fifths: 5, major: "B", minor: "G♯", majorSpelling: "B", minorSpelling: "G#" },
  { fifths: 6, major: "F♯", minor: "D♯", majorSpelling: "F#", minorSpelling: "D#" },
  { fifths: 7, major: "C♯", minor: "A♯", majorSpelling: "C#", minorSpelling: "A#" },
  { fifths: -1, major: "F", minor: "D", majorSpelling: "F", minorSpelling: "D" },
  { fifths: -2, major: "B♭", minor: "G", majorSpelling: "Bb", minorSpelling: "G" },
  { fifths: -3, major: "E♭", minor: "C", majorSpelling: "Eb", minorSpelling: "C" },
  { fifths: -4, major: "A♭", minor: "F", majorSpelling: "Ab", minorSpelling: "F" },
  { fifths: -5, major: "D♭", minor: "B♭", majorSpelling: "Db", minorSpelling: "Bb" },
  { fifths: -6, major: "G♭", minor: "E♭", majorSpelling: "Gb", minorSpelling: "Eb" },
  { fifths: -7, major: "C♭", minor: "A♭", majorSpelling: "Cb", minorSpelling: "Ab" },
];

export const ROMAN_MAJOR = ["I", "ii", "iii", "IV", "V", "vi", "vii°"] as const;
export const ROMAN_MINOR = ["i", "ii°", "III", "iv", "V", "VI", "vii°"] as const;

export const SOLFEGE_MAJOR = ["Do", "Re", "Mi", "Fa", "Sol", "La", "Ti"] as const;
export const SOLFEGE_MINOR = ["Do", "Re", "Me", "Fa", "Sol", "Le", "Ti"] as const;

const SIZE_NAME = [
  "",
  "unison",
  "second",
  "third",
  "fourth",
  "fifth",
  "sixth",
  "seventh",
  "octave",
  "ninth",
  "tenth",
  "eleventh",
  "twelfth",
  "thirteenth",
];

export type IntervalQuality = "P" | "M" | "m" | "A" | "d";

export type IntervalInfo = {
  semitones: number;
  size: number;
  quality: IntervalQuality;
  short: string;
  long: string;
};

export type IntervalSpec = {
  short: string;
  long: string;
  semi: number;
  steps: number;
};

export const INTERVALS: IntervalSpec[] = [
  { short: "m2", long: "minor second", semi: 1, steps: 1 },
  { short: "M2", long: "major second", semi: 2, steps: 1 },
  { short: "m3", long: "minor third", semi: 3, steps: 2 },
  { short: "M3", long: "major third", semi: 4, steps: 2 },
  { short: "P4", long: "perfect fourth", semi: 5, steps: 3 },
  { short: "A4", long: "augmented fourth", semi: 6, steps: 3 },
  { short: "d5", long: "diminished fifth", semi: 6, steps: 4 },
  { short: "P5", long: "perfect fifth", semi: 7, steps: 4 },
  { short: "m6", long: "minor sixth", semi: 8, steps: 5 },
  { short: "M6", long: "major sixth", semi: 9, steps: 5 },
  { short: "m7", long: "minor seventh", semi: 10, steps: 6 },
  { short: "M7", long: "major seventh", semi: 11, steps: 6 },
  { short: "P8", long: "perfect octave", semi: 12, steps: 7 },
];

export function pcOf(midi: number): number {
  return ((midi % 12) + 12) % 12;
}

export function spelledToMidi(n: Spelled): number {
  // Keep the accidental's signed semitone offset. Wrapping it into 0..11
  // without moving the octave made B♯4 sound as C4 and C♭4 sound as B4.
  return (n.octave + 1) * 12 + PC_NATURAL[n.letter] + n.alter;
}

export function parseNote(raw: string): Spelled {
  const m = raw.trim().match(/^([A-Ga-g])(bb|##|b|#|x|♯|♭)?(-?\d)$/);
  if (!m) throw new Error(`Bad note: ${raw}`);
  const letter = m[1].toUpperCase() as Letter;
  const acc = (m[2] ?? "").replace("♯", "#").replace("♭", "b");
  const alter: Alter =
    acc === "bb" ? -2 : acc === "b" ? -1 : acc === "#" ? 1 : acc === "x" || acc === "##" ? 2 : 0;
  return { letter, alter, octave: Number(m[3]) };
}

export function spellLabel(n: Spelled, withOctave = false): string {
  const acc = n.alter === -2 ? "𝄫" : n.alter === -1 ? "♭" : n.alter === 1 ? "♯" : n.alter === 2 ? "𝄪" : "";
  return `${n.letter}${acc}${withOctave ? n.octave : ""}`;
}

export function spellLine(notes: Spelled[]): string {
  return notes.map((n) => spellLabel(n)).join(" ");
}

export function keyByFifths(fifths: number): KeyInfo {
  const found = KEYS.find((k) => k.fifths === fifths);
  if (!found) throw new Error(`No key for fifths ${fifths}`);
  return found;
}

export function signatureAlter(fifths: number, letter: Letter): number {
  if (fifths > 0) {
    const i = SHARP_ORDER.indexOf(letter);
    return i > -1 && i < fifths ? 1 : 0;
  }
  if (fifths < 0) {
    const i = FLAT_ORDER.indexOf(letter);
    return i > -1 && i < -fifths ? -1 : 0;
  }
  return 0;
}

export function signatureSummary(fifths: number): string {
  if (fifths === 0) return "no sharps or flats";
  if (fifths > 0) return `${fifths} sharp${fifths === 1 ? "" : "s"}`;
  const n = -fifths;
  return `${n} flat${n === 1 ? "" : "s"}`;
}

function spellAt(letter: Letter, octave: number, target: number): Spelled {
  let o = octave;
  let alter = target - spelledToMidi({ letter, alter: 0, octave: o });
  // An octave guess that is off by 1 changes the accidental by 12, which is
  // representable. A triple-sharp (alter 3, 15, …) is not: stop instead of
  // looping forever between +12 and -12.
  for (let guard = 0; guard < 8 && (alter > 2 || alter < -2); guard++) {
    o += alter > 2 ? 1 : -1;
    alter = target - spelledToMidi({ letter, alter: 0, octave: o });
  }
  if (alter > 2 || alter < -2 || !Number.isFinite(alter)) {
    throw new Error(`Cannot spell ${letter}${octave} at midi ${target}`);
  }
  return { letter, alter: alter as Alter, octave: o };
}

export function buildScale(tonic: Spelled, formula: number[]): Spelled[] {
  const tonicMidi = spelledToMidi(tonic);
  const start = LETTERS.indexOf(tonic.letter);
  let octave = tonic.octave;
  return formula.map((semi, i) => {
    if (i > 0 && (start + i) % 7 === 0) octave += 1;
    const letter = LETTERS[(start + i) % 7];
    return spellAt(letter, octave, tonicMidi + semi);
  });
}

export function transposeBy(note: Spelled, semitones: number, letterSteps: number): Spelled {
  const target = spelledToMidi(note) + semitones;
  const letterIdx = LETTERS.indexOf(note.letter) + letterSteps;
  const li = ((letterIdx % 7) + 7) % 7;
  const octave = note.octave + Math.floor(letterIdx / 7);
  return spellAt(LETTERS[li], octave, target);
}

export function intervalBetween(a: Spelled, b: Spelled): IntervalInfo {
  const ma = spelledToMidi(a);
  const mb = spelledToMidi(b);
  const lo = mb >= ma ? a : b;
  const hi = mb >= ma ? b : a;
  const semi = Math.abs(mb - ma);
  const steps = hi.octave * 7 + LETTERS.indexOf(hi.letter) - (lo.octave * 7 + LETTERS.indexOf(lo.letter));
  if (steps < 0) {
    // The higher pitch is spelled in a lower octave (B♯3 above C♭4). Semi 0 is
    // still a unison; anything else is not a perfect octave.
    if (semi === 0) {
      return { semitones: 0, size: 1, quality: "P", short: "P1", long: "perfect unison" };
    }
    return {
      semitones: semi,
      size: Math.max(1, semi % 12 || 12),
      quality: "A",
      short: `${semi}st`,
      long: `${semi} semitone${semi === 1 ? "" : "s"}`,
    };
  }
  const size = steps + 1;
  const simpleSize = (steps % 7) + 1;
  const octaves = Math.floor(steps / 7);
  const simpleSemi = semi - octaves * 12;
  const expected: Record<number, number> = { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11 };
  const delta = simpleSemi - expected[simpleSize];
  const perfect = simpleSize === 1 || simpleSize === 4 || simpleSize === 5;
  let quality: IntervalQuality;
  if (perfect) quality = delta === 0 ? "P" : delta > 0 ? "A" : "d";
  else quality = delta === 0 ? "M" : delta === -1 ? "m" : delta > 0 ? "A" : "d";
  const qName =
    quality === "P" ? "perfect" : quality === "M" ? "major" : quality === "m" ? "minor" : quality === "A" ? "augmented" : "diminished";
  const sizeName = SIZE_NAME[size] ?? `interval ${size}`;
  const shortQ = quality === "M" ? "M" : quality === "m" ? "m" : quality;
  return { semitones: semi, size, quality, short: `${shortQ}${size}`, long: `${qName} ${sizeName}` };
}

function atDegree(scale: Spelled[], index: number): Spelled {
  if (index < scale.length) return scale[index];
  const base = scale[index % 7];
  return { ...base, octave: base.octave + Math.floor(index / 7) };
}

export function tertian(scale: Spelled[], degree: number, tones: 3 | 4): Spelled[] {
  const steps = tones === 3 ? [0, 2, 4] : [0, 2, 4, 6];
  return steps.map((k) => atDegree(scale, degree + k));
}

export function majorTriad(tonic: Spelled, degree: number): Spelled[] {
  return tertian(buildScale(tonic, FORMULAS.major), degree, 3);
}

export function minorFunctionScale(tonic: Spelled, degree: number): Spelled[] {
  const kind: ScaleKind = degree === 4 || degree === 6 ? "harmonic" : "natural";
  return buildScale(tonic, FORMULAS[kind]);
}

export function minorTriad(tonic: Spelled, degree: number): Spelled[] {
  return tertian(minorFunctionScale(tonic, degree), degree, 3);
}

export function staffStep(note: Spelled, clef: Clef): number {
  const idx = note.octave * 7 + LETTERS.indexOf(note.letter);
  const ref = clef === "treble" ? 4 * 7 + 2 : 2 * 7 + 4;
  return idx - ref;
}

export function describeStaff(staff: StaffData): string {
  const clef = staff.clef === "treble" ? "treble clef" : "bass clef";
  const key = signatureSummary(staff.fifths);
  const notes = staff.glyphs
    .map((g) => (g.rest || g.pitches.length === 0 ? "rest" : g.pitches.map((p) => spellLabel(p, true)).join(" and ")))
    .join(", ");
  return `${clef}, ${key}${notes ? `, ${notes}` : ""}`;
}

export const CHORD_KINDS = [
  { id: "maj", name: "Major triad", semis: [0, 4, 7] },
  { id: "min", name: "Minor triad", semis: [0, 3, 7] },
  { id: "dim", name: "Diminished triad", semis: [0, 3, 6] },
  { id: "aug", name: "Augmented triad", semis: [0, 4, 8] },
  { id: "dom7", name: "Dominant seventh", semis: [0, 4, 7, 10] },
  { id: "maj7", name: "Major seventh", semis: [0, 4, 7, 11] },
  { id: "min7", name: "Minor seventh", semis: [0, 3, 7, 10] },
  { id: "half", name: "Half-diminished seventh", semis: [0, 3, 6, 10] },
] as const;

export type ChordKindId = (typeof CHORD_KINDS)[number]["id"];
