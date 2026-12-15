import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DRILLS, type DrillId } from "@/lib/music/catalog";

export type SkillStat = {
  level: number;
  correct: number;
  wrong: number;
  streak: number;
  bestStreak: number;
  wrongStreak: number;
};

type ProgressState = {
  skills: Partial<Record<DrillId, SkillStat>>;
  xp: number;
  days: string[];
  levelOf: (id: DrillId) => number;
  statOf: (id: DrillId) => SkillStat;
  record: (id: DrillId, ok: boolean) => void;
  reset: () => void;
};

const DRILL_IDS = new Set<string>(DRILLS.map((d) => d.id));

const empty = (): SkillStat => ({
  level: 1,
  correct: 0,
  wrong: 0,
  streak: 0,
  bestStreak: 0,
  wrongStreak: 0,
});

function count(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(1_000_000, Math.floor(n));
}

function normalizeStat(raw: unknown): SkillStat {
  const s = (raw && typeof raw === "object" ? raw : {}) as Partial<SkillStat>;
  const level = Number(s.level);
  return {
    level: Number.isFinite(level) ? Math.min(6, Math.max(1, Math.round(level))) : 1,
    correct: count(s.correct),
    wrong: count(s.wrong),
    streak: count(s.streak),
    bestStreak: count(s.bestStreak),
    wrongStreak: count(s.wrongStreak),
  };
}

export function localDay(d = new Date()): string {
  const z = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}

export function dayStreak(days: string[]): number {
  if (!Array.isArray(days) || !days.length) return 0;
  const set = new Set(days);
  const cursor = new Date();
  if (!set.has(localDay(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!set.has(localDay(cursor))) return 0;
  }
  let n = 0;
  while (set.has(localDay(cursor))) {
    n += 1;
    cursor.setDate(cursor.getDate() - 1);
    if (n > 400) break;
  }
  return n;
}

function mergeProgress(persisted: unknown, current: ProgressState): ProgressState {
  const p = (persisted && typeof persisted === "object" ? persisted : {}) as Partial<ProgressState>;
  const skills: ProgressState["skills"] = {};
  if (p.skills && typeof p.skills === "object") {
    for (const [id, stat] of Object.entries(p.skills)) {
      if (!DRILL_IDS.has(id)) continue;
      skills[id as DrillId] = normalizeStat(stat);
    }
  }
  const days = Array.isArray(p.days)
    ? p.days.filter((d): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(-90)
    : [];
  return {
    ...current,
    skills,
    days,
    xp: count(p.xp),
  };
}

export const useProgress = create<ProgressState>()(
  persist(
    (set, get) => ({
      skills: {},
      xp: 0,
      days: [],
      levelOf: (id) => normalizeStat(get().skills[id]).level,
      statOf: (id) => normalizeStat(get().skills[id] ?? empty()),
      record: (id, ok) =>
        set((s) => {
          const cur = normalizeStat(s.skills[id] ?? empty());
          let { level, streak, wrongStreak, bestStreak } = cur;
          if (ok) {
            streak += 1;
            wrongStreak = 0;
            // Capture the streak before a level-up zeroes it, or a perfect
            // five never counts as the best streak.
            bestStreak = Math.max(bestStreak, streak);
            if (streak >= 5 && level < 6) {
              level += 1;
              streak = 0;
            }
          } else {
            wrongStreak += 1;
            streak = 0;
            if (wrongStreak >= 3 && level > 1) {
              level -= 1;
              wrongStreak = 0;
            }
          }
          const day = localDay();
          const days = Array.isArray(s.days) && s.days.includes(day) ? s.days : [...(Array.isArray(s.days) ? s.days : []), day].slice(-90);
          return {
            // A miss used to pay 3 points, so failing on purpose raised the score.
            xp: count(s.xp) + (ok ? 12 : 0),
            days,
            skills: {
              ...s.skills,
              [id]: {
                level,
                correct: cur.correct + (ok ? 1 : 0),
                wrong: cur.wrong + (ok ? 0 : 1),
                streak,
                bestStreak,
                wrongStreak,
              },
            },
          };
        }),
      reset: () => set({ skills: {}, xp: 0, days: [] }),
    }),
    { name: "canto-progress-v1", skipHydration: true, merge: mergeProgress },
  ),
);

// One client hydrate. A second call bumps zustand's version and can drop
// an answer recorded between the two reads.
const hydrationTask: Promise<void> =
  typeof window === "undefined"
    ? Promise.resolve()
    : Promise.resolve(useProgress.persist.rehydrate()).then(
        () => undefined,
        () => undefined,
      );

export function whenProgressReady(): Promise<void> {
  if (typeof window !== "undefined" && useProgress.persist.hasHydrated()) return Promise.resolve();
  return hydrationTask;
}