export type Tone = { midi: number; at: number; dur: number };

let ctx: AudioContext | null = null;
let master: GainNode | null = null;

export function unlock(): AudioContext {
  const w = window as Window & { webkitAudioContext?: typeof AudioContext };
  const AC = window.AudioContext ?? w.webkitAudioContext;
  if (!AC) throw new Error("This browser has no Web Audio.");
  if (!ctx || ctx.state === "closed") {
    ctx = new AC();
    master = null;
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function output(context: AudioContext): AudioNode {
  if (!master || master.context !== context) {
    master = context.createGain();
    // A four-note chord plus the bass partials otherwise sums past 1 and clips.
    master.gain.value = 0.72;
    master.connect(context.destination);
  }
  return master;
}

export function audioNow(): number {
  return unlock().currentTime;
}

function envGain(ctx: AudioContext, t: number, peak: number, dur: number): GainNode {
  const g = ctx.createGain();
  const end = t + Math.max(0.09, dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + 0.018);
  g.gain.exponentialRampToValueAtTime(0.0001, end);
  return g;
}

function toneAt(ctx: AudioContext, midi: number, t: number, dur: number, pure: boolean) {
  const freq = 440 * 2 ** ((midi - 69) / 12);
  const partials: [number, number, OscillatorType][] = pure
    ? [[1, 0.16, "sine"]]
    : [
        [1, 0.11, "triangle"],
        [2, 0.045, "sine"],
        [3, 0.022, "sine"],
        [4, 0.01, "sine"],
      ];
  for (const [n, amp, type] of partials) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq * n, t);
    const g = envGain(ctx, t, amp, dur);
    o.connect(g);
    g.connect(output(ctx));
    o.start(t);
    o.stop(t + dur + 0.06);
    o.onended = () => {
      try {
        o.disconnect();
        g.disconnect();
      } catch {
        // Already torn down if the context closed first.
      }
    };
  }
}

export function playTones(tones: Tone[], pure = false): number {
  try {
    const context = unlock();
    const origin = context.currentTime + 0.05;
    for (const tone of tones) toneAt(context, tone.midi, origin + tone.at, tone.dur, pure);
    return tones.reduce((m, t) => Math.max(m, t.at + t.dur), 0);
  } catch {
    return 0;
  }
}

export function playMidi(midi: number, dur = 0.45) {
  playTones([{ midi, at: 0, dur }]);
}

export type Click = { at: number; accent?: boolean };

export function scheduleClicks(clicks: Click[]): { origin: number } {
  const context = unlock();
  const origin = context.currentTime + 0.06;
  const dest = output(context);
  for (const c of clicks) {
    const o = context.createOscillator();
    const g = context.createGain();
    o.type = "square";
    o.frequency.setValueAtTime(c.accent ? 1480 : 980, origin + c.at);
    const peak = c.accent ? 0.09 : 0.05;
    g.gain.setValueAtTime(peak, origin + c.at);
    g.gain.exponentialRampToValueAtTime(0.0001, origin + c.at + 0.045);
    o.connect(g);
    g.connect(dest);
    o.start(origin + c.at);
    o.stop(origin + c.at + 0.05);
    o.onended = () => {
      try {
        o.disconnect();
        g.disconnect();
      } catch {
        // Already torn down if the context closed first.
      }
    };
  }
  return { origin };
}
