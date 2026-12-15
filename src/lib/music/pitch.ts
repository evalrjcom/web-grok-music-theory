/** Hold a microphone open briefly and return one MIDI note, or null if the pitch never settled. */
export async function listenForMidi(shouldStop: () => boolean): Promise<number | null> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    throw new Error("No microphone");
  }
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
  const w = window as Window & { webkitAudioContext?: typeof AudioContext };
  const AC = window.AudioContext ?? w.webkitAudioContext;
  if (!AC) {
    stream.getTracks().forEach((track) => track.stop());
    throw new Error("No audio");
  }
  const context = new AC();
  if (context.state === "suspended") void context.resume();
  const source = context.createMediaStreamSource(stream);
  const analyser = context.createAnalyser();
  analyser.fftSize = 1024;
  source.connect(analyser);
  const buf = new Float32Array(analyser.fftSize);
  const hits: number[] = [];
  const start = performance.now();
  try {
    while (performance.now() - start < 2200) {
      if (shouldStop()) return null;
      analyser.getFloatTimeDomainData(buf);
      const hz = autocorrelate(buf, context.sampleRate);
      if (hz) hits.push(69 + 12 * Math.log2(hz / 440));
      await new Promise((resolve) => window.setTimeout(resolve, 50));
    }
  } finally {
    stream.getTracks().forEach((track) => track.stop());
    source.disconnect();
    void context.close();
  }
  if (hits.length < 6) return null;
  hits.sort((a, b) => a - b);
  const mid = hits[Math.floor(hits.length / 2)];
  const close = hits.filter((n) => Math.abs(n - mid) <= 0.65);
  // A noisy room scatters the readings. Require a cluster before naming a note.
  if (close.length < hits.length * 0.55) return null;
  return Math.round(mid);
}

function autocorrelate(buf: Float32Array, sampleRate: number): number | null {
  let energy = 0;
  for (let i = 0; i < buf.length; i += 2) energy += buf[i] * buf[i];
  if (energy < 0.02) return null;
  const minLag = Math.floor(sampleRate / 880);
  const maxLag = Math.floor(sampleRate / 85);
  let best = 0;
  let bestLag = -1;
  for (let lag = minLag; lag <= maxLag; lag += 2) {
    let sum = 0;
    const last = buf.length - lag;
    for (let i = 0; i < last; i += 4) sum += buf[i] * buf[i + lag];
    if (sum > best) {
      best = sum;
      bestLag = lag;
    }
  }
  if (bestLag < 0 || best <= 0) return null;
  const hz = sampleRate / bestLag;
  if (hz < 85 || hz > 880) return null;
  return hz;
}
