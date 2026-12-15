import { parseNote, type StaffData } from "@/lib/music/theory";

export type Pillar = "theory" | "ear" | "sight";

export type DrillId =
  | "higher-lower"
  | "degrees"
  | "intervals-ear"
  | "chords-ear"
  | "melody-ear"
  | "progressions"
  | "notes"
  | "rhythm"
  | "sight-play"
  | "keys"
  | "intervals-eye"
  | "scales"
  | "chords-spell"
  | "romans";

export type DrillMeta = {
  id: DrillId;
  pillar: Pillar;
  title: string;
  blurb: string;
  coach: string;
};

export const DRILLS: DrillMeta[] = [
  {
    id: "notes",
    pillar: "sight",
    title: "Name the note",
    blurb: "Treble, then bass, then the signature that changes the name.",
    coach: "Say the letter before you look for a fingering.",
  },
  {
    id: "rhythm",
    pillar: "sight",
    title: "Tap the rhythm",
    blurb: "A count-in, then the bar. Stay with the click.",
    coach: "Feel the pulse during the count-in. Tap note onsets, not the clicks.",
  },
  {
    id: "sight-play",
    pillar: "sight",
    title: "Read a line",
    blurb: "A line on one staff, then bass and soprano together.",
    coach: "Keep your eye one note ahead of your hand.",
  },
  {
    id: "higher-lower",
    pillar: "ear",
    title: "Higher or lower",
    blurb: "Two pitches. Which way did the second one move?",
    coach: "Hum the first note, then the second. The voice settles the argument.",
  },
  {
    id: "degrees",
    pillar: "ear",
    title: "Scale degrees",
    blurb: "A tonic, then a note. Name its solfege.",
    coach: "Sing up the scale silently until you land on what you heard.",
  },
  {
    id: "intervals-ear",
    pillar: "ear",
    title: "Intervals by ear",
    blurb: "From a second to an octave, ascending and later descending.",
    coach: "Attach a song you already know to each interval, then check the semitones.",
  },
  {
    id: "chords-ear",
    pillar: "ear",
    title: "Chord quality",
    blurb: "Major, minor, diminished, augmented, then the sevenths.",
    coach: "Hear the third first. Major brightens; minor darkens. The fifth decides dim and aug.",
  },
  {
    id: "melody-ear",
    pillar: "ear",
    title: "Melodic dictation",
    blurb: "A short line in a key. Play it back.",
    coach: "Lock the tonic, then collect pitches one at a time. Replay before you guess the leap.",
  },
  {
    id: "progressions",
    pillar: "ear",
    title: "Progressions",
    blurb: "Cadence names first, then four-chord progressions.",
    coach: "Bass first. Most of these basses walk 1–4–5–1 or step to the relative minor.",
  },
  {
    id: "keys",
    pillar: "theory",
    title: "Key signatures",
    blurb: "Sharps, flats, and the relative minor that shares them.",
    coach: "Last sharp names the leading tone. Second-to-last flat names the major key.",
  },
  {
    id: "intervals-eye",
    pillar: "theory",
    title: "Intervals on the staff",
    blurb: "Count letters for the size, semitones for the quality.",
    coach: "Letter count first, including both notes. Quality second.",
  },
  {
    id: "scales",
    pillar: "theory",
    title: "Scales and modes",
    blurb: "Major, three minors, then the church modes.",
    coach: "Write the letters first, with no skips, then add the accidentals.",
  },
  {
    id: "chords-spell",
    pillar: "theory",
    title: "Spell the chord",
    blurb: "Triads, inversions, sevenths.",
    coach: "Stack thirds on the root, then rotate until the asked bass is on the bottom.",
  },
  {
    id: "romans",
    pillar: "theory",
    title: "Roman numerals",
    blurb: "Function in major and minor, then a borrowed chord.",
    coach: "Put the chord in the key’s scale. The root’s degree is the numeral; quality sets the case.",
  },
];

export const DRILL_MAP: Record<DrillId, DrillMeta> = Object.fromEntries(DRILLS.map((d) => [d.id, d])) as Record<
  DrillId,
  DrillMeta
>;

export function drillsFor(pillar: Pillar): DrillMeta[] {
  return DRILLS.filter((d) => d.pillar === pillar);
}

export type Stage = "Foundations" | "Elementary" | "Intermediate" | "Advanced";

export type Block =
  | { type: "p"; text: string }
  | { type: "h"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "staff"; staff: StaffData; caption?: string }
  | { type: "note"; text: string };

export type Lesson = {
  id: string;
  stage: Stage;
  title: string;
  minutes: number;
  drill: DrillId;
  summary: string;
  blocks: Block[];
};

const n = (s: string) => parseNote(s);

function line(clef: StaffData["clef"], fifths: number, notes: string[], dur: StaffData["glyphs"][number]["dur"] = "q"): StaffData {
  return {
    clef,
    fifths,
    glyphs: notes.map((p) => ({ pitches: [n(p)], dur })),
  };
}

export const STAGES: Stage[] = ["Foundations", "Elementary", "Intermediate", "Advanced"];

export const LESSONS: Lesson[] = [
  {
    id: "staff",
    stage: "Foundations",
    title: "The staff and the clefs",
    minutes: 6,
    drill: "notes",
    summary: "Five lines, two clefs, and where middle C actually sits.",
    blocks: [
      {
        type: "p",
        text: "A staff is five lines and four spaces. Higher on the page is higher in pitch. The clef tells you which letter lives on which line — without it, the staff is only a picture of up and down.",
      },
      {
        type: "h",
        text: "Treble",
      },
      {
        type: "p",
        text: "The treble clef curls around the G above middle C, the second line. From the bottom, the lines read E G B D F. The spaces read F A C E.",
      },
      {
        type: "staff",
        staff: line("treble", 0, ["E4", "G4", "B4", "D5", "F5"]),
        caption: "Treble lines, bottom to top: E G B D F.",
      },
      {
        type: "h",
        text: "Bass",
      },
      {
        type: "p",
        text: "The bass clef’s two dots bracket the F below middle C, the fourth line. Lines, bottom to top: G B D F A. Spaces: A C E G.",
      },
      {
        type: "staff",
        staff: line("bass", 0, ["G2", "B2", "D3", "F3", "A3"]),
        caption: "Bass lines: G B D F A.",
      },
      {
        type: "note",
        text: "Middle C is one ledger line below the treble staff and one ledger line above the bass staff. It is the hinge of the grand staff, not a different note in each clef.",
      },
      {
        type: "staff",
        staff: line("treble", 0, ["C4", "E4", "G4"]),
        caption: "Middle C, then E and G in treble.",
      },
    ],
  },
  {
    id: "keyboard",
    stage: "Foundations",
    title: "Half steps and the keyboard",
    minutes: 5,
    drill: "higher-lower",
    summary: "The smallest move, and why E–F and B–C have no black key.",
    blocks: [
      {
        type: "p",
        text: "A half step is the distance from one key to the next key, white or black. A whole step is two half steps. Those two distances build every scale you will meet.",
      },
      {
        type: "ul",
        items: [
          "E to F is a half step. B to C is a half step. No black key sits between them.",
          "C to D is a whole step. The black key between them is C♯, which is the same key as D♭.",
          "Going right is higher. Going left is lower. Same key, same pitch — even if the spelling changes.",
        ],
      },
      {
        type: "note",
        text: "Enharmonic means two spellings, one key: F♯ and G♭, C♯ and D♭, B and C♭. The ear cannot tell them apart. The staff can, and later the key signature will tell you which spelling is honest.",
      },
    ],
  },
  {
    id: "rhythm",
    stage: "Foundations",
    title: "Note values and meter",
    minutes: 7,
    drill: "rhythm",
    summary: "How long a note lasts, and how a time signature counts.",
    blocks: [
      {
        type: "p",
        text: "Pitch is where a note sits. Duration is how long it is held. In 4/4 the quarter note is one beat, and four quarters fill the bar.",
      },
      {
        type: "ul",
        items: [
          "Whole note — 4 beats. An open head, no stem.",
          "Half note — 2 beats. An open head with a stem.",
          "Quarter note — 1 beat. A filled head with a stem.",
          "Eighth note — half a beat. A filled head, a stem, and a flag. Two eighths are usually beamed.",
          "Sixteenth note — a quarter of a beat. Two flags, or a double beam.",
        ],
      },
      {
        type: "p",
        text: "The top number of a time signature is how many beats in a bar. The bottom number is which note value gets one beat. 3/4 is three quarter-notes. 6/8 is six eighth-notes, usually felt as two larger beats.",
      },
      {
        type: "staff",
        staff: {
          clef: "treble",
          fifths: 0,
          time: [4, 4],
          glyphs: [
            { pitches: [n("B4")], dur: "q" },
            { pitches: [n("B4")], dur: "q" },
            { pitches: [n("B4")], dur: "e", beam: 1 },
            { pitches: [n("B4")], dur: "e", beam: 1 },
            { pitches: [n("B4")], dur: "q" },
          ],
        },
        caption: "Quarter, quarter, two beamed eighths, quarter. That is one bar of 4/4.",
      },
      {
        type: "note",
        text: "A rest is silence with a job. It occupies the same time as the note it replaces. When you tap, you tap onsets of notes — not the rests, and not the metronome clicks.",
      },
    ],
  },
  {
    id: "accidentals",
    stage: "Foundations",
    title: "Sharps, flats, and naturals",
    minutes: 5,
    drill: "notes",
    summary: "Accidentals change a letter by a half step, and they last the bar.",
    blocks: [
      {
        type: "p",
        text: "A sharp raises a letter by a half step. A flat lowers it by a half step. A natural cancels a sharp or flat that was already in force.",
      },
      {
        type: "ul",
        items: [
          "On the keyboard, F♯ is the black key to the right of F. B♭ is the black key to the left of B.",
          "In a measure, an accidental sticks to that letter and octave until the barline, or until another accidental cancels it.",
          "A key signature is a standing accidental. In G major every F is F♯ unless a natural says otherwise.",
        ],
      },
      {
        type: "staff",
        staff: line("treble", 1, ["F#5", "G4", "A4", "F#5"]),
        caption: "One sharp in the signature. The F on the top line is F♯ even though no accidental is printed on the note.",
      },
    ],
  },
  {
    id: "major",
    stage: "Elementary",
    title: "Major scales and key signatures",
    minutes: 8,
    drill: "keys",
    summary: "The whole-whole-half pattern, and the circle that organizes it.",
    blocks: [
      {
        type: "p",
        text: "A major scale is eight letters, the last one a repeat of the first an octave higher. The steps are whole, whole, half, whole, whole, whole, half. You may not skip a letter. Accidentals do the adjusting.",
      },
      {
        type: "ul",
        items: [
          "C major needs nothing: C D E F G A B C.",
          "G major needs one sharp, F♯, so the half step from leading tone to tonic still lands.",
          "F major needs one flat, B♭, so the fourth degree stays a perfect fourth above the tonic.",
        ],
      },
      {
        type: "h",
        text: "Reading a signature",
      },
      {
        type: "p",
        text: "Sharps are written F C G D A E B. The last sharp is the leading tone; the major key is a half step above it. Flats are written B E A D G C F. The second-to-last flat is itself the name of the major key. One flat is the exception you memorize: F major.",
      },
      {
        type: "note",
        text: "Every major key has a relative minor that shares its signature. The relative minor starts on the sixth degree: A minor shares C major’s empty signature, E minor shares G major’s one sharp.",
      },
    ],
  },
  {
    id: "intervals",
    stage: "Elementary",
    title: "Intervals",
    minutes: 8,
    drill: "intervals-eye",
    summary: "Size by letter, quality by semitone.",
    blocks: [
      {
        type: "p",
        text: "An interval is the distance between two notes. Its size is how many letters it covers, counting both ends: C up to E is a third (C–D–E). Its quality is how many semitones that size contains.",
      },
      {
        type: "ul",
        items: [
          "Unisons, fourths, fifths, and octaves are perfect when they match the major scale. One semitone larger is augmented. One smaller is diminished.",
          "Seconds, thirds, sixths, and sevenths are major when they match the major scale, minor when they are one semitone smaller.",
          "The tritone is the awkward one in the middle: an augmented fourth (C–F♯) or a diminished fifth (C–G♭). Same keys, different spellings, different jobs.",
        ],
      },
      {
        type: "staff",
        staff: {
          clef: "treble",
          fifths: 0,
          glyphs: [
            { pitches: [n("C4"), n("E4")], dur: "h" },
            { pitches: [n("C4"), n("G4")], dur: "h" },
          ],
        },
        caption: "A major third, then a perfect fifth, both measured up from C.",
      },
      {
        type: "note",
        text: "If you only count semitones you will call both the augmented fourth and the diminished fifth “6”. Spell them. The letter tells you the size; the size tells you the name.",
      },
    ],
  },
  {
    id: "minor",
    stage: "Elementary",
    title: "The three minor scales",
    minutes: 7,
    drill: "scales",
    summary: "Natural, harmonic, and melodic — one tonic, three sixths and sevenths.",
    blocks: [
      {
        type: "p",
        text: "Minor starts like the sixth mode of its relative major. A natural minor is A B C D E F G A: the half steps fall between 2–3 and 5–6. That is the Aeolian collection, and it is only the first of three forms you need.",
      },
      {
        type: "ul",
        items: [
          "Natural minor lowers scale degrees 3, 6, and 7 of the parallel major.",
          "Harmonic minor raises the 7th back up, so the leading tone pulls to the tonic. The step from 6 to 7 becomes an augmented second — that is the sound.",
          "Melodic minor, ascending, raises both 6 and 7, which smooths that augmented second when a line is climbing. Classical practice lowers them again on the way down; we drill the ascending form.",
        ],
      },
      {
        type: "note",
        text: "In real music the three forms are not three songs. They are three ways a minor key treats degrees 6 and 7. Harmony likes the raised 7th. Melody often likes both raised when it ascends.",
      },
    ],
  },
  {
    id: "triads",
    stage: "Intermediate",
    title: "Triads and inversions",
    minutes: 7,
    drill: "chords-spell",
    summary: "Four qualities, and what changes when the bass is not the root.",
    blocks: [
      {
        type: "p",
        text: "A triad stacks two thirds on a root. The bottom third and the outer fifth decide the quality.",
      },
      {
        type: "ul",
        items: [
          "Major — major third, perfect fifth. C E G.",
          "Minor — minor third, perfect fifth. C E♭ G.",
          "Diminished — minor third, diminished fifth. C E♭ G♭.",
          "Augmented — major third, augmented fifth. C E G♯.",
        ],
      },
      {
        type: "p",
        text: "Inversion does not change the root. It changes which chord tone is in the bass. Root position: root in the bass. First inversion: third in the bass. Second inversion: fifth in the bass. D F A is D minor in first inversion, not a new chord called F something, as long as you still hear D as the root.",
      },
      {
        type: "staff",
        staff: {
          clef: "treble",
          fifths: 0,
          glyphs: [
            { pitches: [n("D4"), n("F4"), n("A4")], dur: "h" },
            { pitches: [n("F4"), n("A4"), n("D5")], dur: "h" },
          ],
        },
        caption: "D minor in root position, then in first inversion. Same three letters.",
      },
    ],
  },
  {
    id: "sevenths",
    stage: "Intermediate",
    title: "Seventh chords",
    minutes: 7,
    drill: "chords-spell",
    summary: "One more third, and the dominant seventh you will hear everywhere.",
    blocks: [
      {
        type: "p",
        text: "A seventh chord stacks a third on top of a triad. Name it by the triad plus the seventh measured from the root.",
      },
      {
        type: "ul",
        items: [
          "Major seventh — major triad, major seventh. C E G B. The seventh almost rubs the octave.",
          "Dominant seventh — major triad, minor seventh. C E G B♭. This is V7 in F major. It wants to resolve.",
          "Minor seventh — minor triad, minor seventh. C E♭ G B♭.",
          "Half-diminished seventh — diminished triad, minor seventh. C E♭ G♭ B♭. This is viiø7 in D♭ major.",
          "Fully diminished seventh — diminished triad, diminished seventh. You will meet it as a passing and leading-tone color.",
        ],
      },
      {
        type: "note",
        text: "Figured-bass names for inversions count intervals above the bass: 7, 6/5, 4/3, 4/2. If the figures are not yet fluent, spell from the bass and then find which tone is the root. The root is the letter that makes the stack thirds.",
      },
    ],
  },
  {
    id: "function",
    stage: "Intermediate",
    title: "Function, numerals, cadences",
    minutes: 8,
    drill: "romans",
    summary: "Chords as jobs inside a key, not just as stacks of notes.",
    blocks: [
      {
        type: "p",
        text: "Number the scale degrees with Roman numerals. Uppercase is major, lowercase is minor, a circle means diminished. In C major the diatonic triads are I ii iii IV V vi vii°.",
      },
      {
        type: "ul",
        items: [
          "Tonic function — I, and often vi. Home.",
          "Subdominant function — IV and ii. Motion away from home, preparing the dominant.",
          "Dominant function — V and vii°. The leading tone leans back into the tonic.",
        ],
      },
      {
        type: "p",
        text: "In minor, common practice raises the leading tone for the dominant. So the usual set is i ii° III iv V VI vii° — a major V, not the minor v of the natural scale. That raised 7th is why harmonic minor exists.",
      },
      {
        type: "h",
        text: "Cadences",
      },
      {
        type: "ul",
        items: [
          "Authentic — V to I, or V7 to I. The full stop.",
          "Half — a phrase that rests on V. The comma.",
          "Plagal — IV to I. The amen.",
          "Deceptive — V to vi. You expected home and got the relative minor.",
        ],
      },
    ],
  },
  {
    id: "modes",
    stage: "Advanced",
    title: "Modes",
    minutes: 6,
    drill: "scales",
    summary: "Seven rotations of the major collection, each with its own tonic.",
    blocks: [
      {
        type: "p",
        text: "Play only the white keys and change which note you treat as home. That is the modal system in its cleanest form. Each mode is a major scale started on a different degree — or, more usefully, a major or minor scale with one altered degree.",
      },
      {
        type: "ul",
        items: [
          "Ionian — major. C to C on the white keys.",
          "Dorian — natural minor with a raised 6th. D to D. Minor, but the 6th is bright.",
          "Phrygian — natural minor with a lowered 2nd. E to E. The half step above the tonic is the mark.",
          "Lydian — major with a raised 4th. F to F.",
          "Mixolydian — major with a lowered 7th. G to G. Dominant in character, no leading tone.",
          "Aeolian — natural minor. A to A.",
          "Locrian — minor with a lowered 2nd and a lowered 5th. B to B. Unstable, because the tonic triad is diminished.",
        ],
      },
      {
        type: "note",
        text: "When someone says “D Dorian”, do not think “the second mode, so start on E”. Think “D is home, and the collection is the C major collection, which puts B natural in the scale instead of B♭.”",
      },
    ],
  },
  {
    id: "chromatic",
    stage: "Advanced",
    title: "Secondary dominants and borrowed chords",
    minutes: 8,
    drill: "romans",
    summary: "Tonicize a degree that is not the tonic, or borrow a color from the parallel minor.",
    blocks: [
      {
        type: "p",
        text: "A secondary dominant is the dominant of some chord other than I. In C major, V/V is the dominant of V: D major, D F♯ A, pulling to G. The F♯ does not change the key. It tonicizes G for a moment, then the real cadence can still land on C.",
      },
      {
        type: "ul",
        items: [
          "V/V resolves to V. V/ii resolves to ii. V/vi resolves to vi.",
          "The temporary leading tone is the accidental you are looking for. In a sharp key it is often one more sharp; in a flat key it is often a natural.",
          "If the new accidental sticks and the cadence confirms a new tonic, that is a modulation, not a tonicization.",
        ],
      },
      {
        type: "p",
        text: "Borrowed chords come from the parallel mode. In C major, an F minor triad (F A♭ C) is a borrowed iv from C minor. A♭ major is a borrowed ♭VI. They darken a major key without leaving it, as long as C still feels like home.",
      },
      {
        type: "note",
        text: "Analysis order when a chord looks foreign: can it be a diatonic numeral? If not, is it V-of-something that resolves there? If not, does it belong to the parallel minor? If it does none of those and the tonal center has moved, call the modulation.",
      },
    ],
  },
];

export function lessonById(id: string): Lesson | undefined {
  return LESSONS.find((l) => l.id === id);
}
