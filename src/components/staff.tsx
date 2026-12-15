import { describeStaff, signatureAlter, staffStep, type Dur, type Spelled, type StaffData } from "@/lib/music/theory";

const GAP = 12;
const TOP = 58;
const BOTTOM = 64;
const SHARP_STEPS = { treble: [8, 5, 9, 6, 3, 7, 4], bass: [6, 3, 7, 4, 1, 5, 2] };
const FLAT_STEPS = { treble: [4, 7, 3, 6, 2, 5, 1], bass: [2, 5, 1, 4, 0, 3, 6] };
const ADVANCE: Record<Dur, number> = { w: 62, h: 50, q: 42, e: 34, s: 30 };

function yOf(step: number, bottomY: number) {
  return bottomY - step * (GAP / 2);
}

function ledgers(step: number): number[] {
  const lines: number[] = [];
  if (step <= -2) {
    const lowest = step % 2 === 0 ? step : step + 1;
    for (let s = -2; s >= lowest; s -= 2) lines.push(s);
  }
  if (step >= 10) {
    const highest = step % 2 === 0 ? step : step - 1;
    for (let s = 10; s <= highest; s += 2) lines.push(s);
  }
  return lines;
}

function TrebleClef({ x, gY }: { x: number; gY: number }) {
  const scale = (GAP * 6.4) / 40.768;
  const glyphGY = 22.4;
  return (
    <g transform={`translate(${x} ${gY - glyphGY * scale}) scale(${scale})`}>
      <path
        fill="currentColor"
        d="m12.049 3.5296c0.305 3.1263-2.019 5.6563-4.0772 7.7014-0.9349 0.897-0.155 0.148-0.6437 0.594-0.1022-0.479-0.2986-1.731-0.2802-2.11 0.1304-2.6939 2.3198-6.5875 4.2381-8.0236 0.309 0.5767 0.563 0.6231 0.763 1.8382zm0.651 16.142c-1.232-0.906-2.85-1.144-4.3336-0.885-0.1913-1.255-0.3827-2.51-0.574-3.764 2.3506-2.329 4.9066-5.0322 5.0406-8.5394 0.059-2.232-0.276-4.6714-1.678-6.4836-1.7004 0.12823-2.8995 2.156-3.8019 3.4165-1.4889 2.6705-1.1414 5.9169-0.57 8.7965-0.8094 0.952-1.9296 1.743-2.7274 2.734-2.3561 2.308-4.4085 5.43-4.0046 8.878 0.18332 3.334 2.5894 6.434 5.8702 7.227 1.2457 0.315 2.5639 0.346 3.8241 0.099 0.2199 2.25 1.0266 4.629 0.0925 6.813-0.7007 1.598-2.7875 3.004-4.3325 2.192-0.5994-0.316-0.1137-0.051-0.478-0.252 1.0698-0.257 1.9996-1.036 2.26-1.565 0.8378-1.464-0.3998-3.639-2.1554-3.358-2.262 0.046-3.1904 3.14-1.7356 4.685 1.3468 1.52 3.833 1.312 5.4301 0.318 1.8125-1.18 2.0395-3.544 1.8325-5.562-0.07-0.678-0.403-2.67-0.444-3.387 0.697-0.249 0.209-0.059 1.193-0.449 2.66-1.053 4.357-4.259 3.594-7.122-0.318-1.469-1.044-2.914-2.302-3.792zm0.561 5.757c0.214 1.991-1.053 4.321-3.079 4.96-0.136-0.795-0.172-1.011-0.2626-1.475-0.4822-2.46-0.744-4.987-1.116-7.481 1.6246-0.168 3.4576 0.543 4.0226 2.184 0.244 0.577 0.343 1.197 0.435 1.812zm-5.1486 5.196c-2.5441 0.141-4.9995-1.595-5.6343-4.081-0.749-2.153-0.5283-4.63 0.8207-6.504 1.1151-1.702 2.6065-3.105 4.0286-4.543 0.183 1.127 0.366 2.254 0.549 3.382-2.9906 0.782-5.0046 4.725-3.215 7.451 0.5324 0.764 1.9765 2.223 2.7655 1.634-1.102-0.683-2.0033-1.859-1.8095-3.227-0.0821-1.282 1.3699-2.911 2.6513-3.198 0.4384 2.869 0.9413 6.073 1.3797 8.943-0.5054 0.1-1.0211 0.143-1.536 0.143z"
      />
    </g>
  );
}

function BassClef({ x, bottomY }: { x: number; bottomY: number }) {
  const y = (step: number) => yOf(step, bottomY);
  const yF = y(6);
  return (
    <g fill="currentColor">
      <path
        d={`M ${x + 9} ${yF}
            C ${x + 8} ${y(9.6)}, ${x + 30} ${y(9.8)}, ${x + 32} ${y(7.4)}
            C ${x + 34} ${y(4.8)}, ${x + 20} ${y(3.4)}, ${x + 13} ${y(4.8)}
            C ${x + 7} ${y(5.8)}, ${x + 11} ${y(6.8)}, ${x + 18} ${y(6.5)}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.7}
        strokeLinecap="round"
      />
      <circle cx={x + 9} cy={yF} r={2.5} />
      <circle cx={x + 40} cy={y(7)} r={2.35} />
      <circle cx={x + 40} cy={y(5)} r={2.35} />
    </g>
  );
}

function Sharp({ x, y }: { x: number; y: number }) {
  return (
    <g stroke="currentColor" strokeLinecap="square">
      <line x1={x - 3.2} y1={y - 9} x2={x - 3.2} y2={y + 8} strokeWidth={1.2} />
      <line x1={x + 3} y1={y - 8} x2={x + 3} y2={y + 9} strokeWidth={1.2} />
      <line x1={x - 6.5} y1={y - 1.5} x2={x + 6.2} y2={y - 4.2} strokeWidth={2.3} />
      <line x1={x - 6.5} y1={y + 4.4} x2={x + 6.2} y2={y + 1.6} strokeWidth={2.3} />
    </g>
  );
}

function Flat({ x, y }: { x: number; y: number }) {
  return (
    <g stroke="currentColor" fill="none" strokeLinecap="round">
      <line x1={x - 3} y1={y - 14} x2={x - 3} y2={y + 6} strokeWidth={1.5} />
      <path d={`M ${x - 3} ${y + 5.5} C ${x + 7} ${y + 5}, ${x + 6.5} ${y - 7}, ${x - 3} ${y - 1.5}`} strokeWidth={1.5} />
    </g>
  );
}

function Natural({ x, y }: { x: number; y: number }) {
  return (
    <g stroke="currentColor" strokeLinecap="square">
      <line x1={x - 3.4} y1={y - 8} x2={x - 3.4} y2={y + 6} strokeWidth={1.3} />
      <line x1={x + 3.2} y1={y - 6} x2={x + 3.2} y2={y + 8} strokeWidth={1.3} />
      <line x1={x - 3.4} y1={y - 1} x2={x + 3.2} y2={y - 4} strokeWidth={2.2} />
      <line x1={x - 3.4} y1={y + 4} x2={x + 3.2} y2={y + 1} strokeWidth={2.2} />
    </g>
  );
}

function DoubleSharp({ x, y }: { x: number; y: number }) {
  return (
    <g stroke="currentColor" strokeWidth={1.7} strokeLinecap="square">
      <line x1={x - 5} y1={y - 5} x2={x + 5} y2={y + 5} />
      <line x1={x - 5} y1={y + 5} x2={x + 5} y2={y - 5} />
    </g>
  );
}

function Accidental({ alter, x, y }: { alter: number; x: number; y: number }) {
  // A positive alter used to always draw one sharp, so a double sharp (F𝄪) looked like F♯.
  if (alter >= 2) return <DoubleSharp x={x} y={y} />;
  if (alter === 1) return <Sharp x={x} y={y} />;
  if (alter <= -2) {
    return (
      <g>
        <Flat x={x - 6} y={y} />
        <Flat x={x + 5} y={y} />
      </g>
    );
  }
  if (alter === -1) return <Flat x={x} y={y} />;
  return <Natural x={x} y={y} />;
}

function QuarterRest({ x, y }: { x: number; y: number }) {
  return (
    <path
      fill="currentColor"
      transform={`translate(${x - 6} ${y})`}
      d="M7.2 -16.5 C4.2 -16.2 3.2 -12.5 6.4 -10.2 C9.2 -8.2 5.2 -6.4 3.6 -4.2 C6.6 -3.2 10.2 -2.4 8.2 1.2 C6.4 4.4 2.6 4.8 3.4 8.2 C5.6 7.2 9.4 6.2 8.6 3.2 C12.2 1.6 8.4 -1.6 10.2 -6.4 C11.6 -10.4 8.6 -14.6 7.2 -16.5 Z"
    />
  );
}

export function Staff({ data, caption, mark }: { data: StaffData; caption?: string; mark?: number }) {
  const bottomY = TOP + 4 * GAP;
  const height = TOP + 4 * GAP + BOTTOM;
  let cursor = data.clef === "treble" ? 52 : 56;
  const rawFifths = Math.abs(data.fifths);
  const sigCount = Number.isFinite(rawFifths) ? Math.min(7, Math.floor(rawFifths)) : 0;
  const sigX = cursor + 2;
  if (sigCount) cursor += sigCount * 13 + 10;
  const timeX = cursor;
  if (data.time) cursor += 26;

  const placed = data.glyphs.map((g) => {
    const showAcc = (g.rest ? [] : g.pitches).filter((p) => p.alter !== signatureAlter(data.fifths, p.letter));
    const x = cursor + (showAcc.length ? 16 : 0);
    cursor += (ADVANCE[g.dur] ?? 42) + (showAcc.length ? 16 : 0);
    const steps = g.pitches.map((p) => staffStep(p, data.clef));
    const avg = steps.length ? steps.reduce((s, n) => s + n, 0) / steps.length : 4;
    const up = avg < 4;
    const extremeStep = steps.length ? (up ? Math.max(...steps) : Math.min(...steps)) : 4;
    return { g, x, showAcc, steps, up, headY: yOf(extremeStep, bottomY) };
  });

  const width = Math.max(cursor + 18, 300);
  // Split a beam wherever a rest, a longer note, or a different id breaks the run.
  // Two eighths with the same id used to draw one beam across the quarter between them.
  const beamGroups = new Map<string, typeof placed>();
  const beamed = new Set<(typeof placed)[number]>();
  let runKey = "";
  for (let i = 0; i < placed.length; i++) {
    const item = placed[i];
    const beamable = item.g.beam != null && !item.g.rest && (item.g.dur === "e" || item.g.dur === "s");
    const prev = placed[i - 1];
    const continues =
      beamable &&
      !!prev &&
      runKey !== "" &&
      prev.g.beam === item.g.beam &&
      !prev.g.rest &&
      (prev.g.dur === "e" || prev.g.dur === "s");
    if (!beamable) {
      runKey = "";
      continue;
    }
    if (!continues) runKey = `${item.g.beam}@${i}`;
    const list = beamGroups.get(runKey) ?? [];
    list.push(item);
    beamGroups.set(runKey, list);
  }
  for (const list of beamGroups.values()) {
    if (list.length > 1) list.forEach((item) => beamed.add(item));
  }

  return (
    <figure className="w-full min-w-0">
      <div className="w-full overflow-x-auto">
        <svg
          role="img"
          aria-label={describeStaff(data)}
          viewBox={`0 0 ${width} ${height}`}
          className="w-full text-ink"
          style={{ minWidth: width > 360 ? width * 0.72 : undefined }}
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <line key={i} x1={6} x2={width - 8} y1={bottomY - i * GAP} y2={bottomY - i * GAP} stroke="currentColor" strokeWidth={1.15} />
          ))}
          {data.clef === "treble" ? <TrebleClef x={4} gY={yOf(2, bottomY)} /> : <BassClef x={2} bottomY={bottomY} />}
          {Array.from({ length: sigCount }, (_, i) => {
            const steps = data.fifths > 0 ? SHARP_STEPS[data.clef] : FLAT_STEPS[data.clef];
            const y = yOf(steps[i], bottomY);
            const x = sigX + i * 13;
            return data.fifths > 0 ? <Sharp key={i} x={x} y={y} /> : <Flat key={i} x={x + 4} y={y} />;
          })}
          {data.time ? (
            <g fill="currentColor" style={{ fontFamily: "Fraunces, Georgia, serif" }}>
              <text x={timeX} y={yOf(6, bottomY) + 5} fontSize={21}>
                {data.time[0]}
              </text>
              <text x={timeX} y={yOf(2, bottomY) + 5} fontSize={21}>
                {data.time[1]}
              </text>
            </g>
          ) : null}
          {placed.map((item, gi) => (
            <GlyphShape key={gi} item={item} bottomY={bottomY} beamed={beamed.has(item)} />
          ))}
          {[...beamGroups.entries()].map(([id, group]) => {
            if (group.length < 2) return null;
            const up = group.filter((g) => g.up).length >= group.length / 2;
            const stemX = (item: (typeof group)[number]) => (up ? item.x + 6.4 : item.x - 6.4);
            const heads = group.map((item) => item.headY);
            const beamY = up ? Math.min(...heads) - 34 : Math.max(...heads) + 34;
            const x1 = stemX(group[0]);
            const x2 = stemX(group[group.length - 1]);
            const double = group.every((g) => g.g.dur === "s");
            return (
              <g key={`beam-${id}`}>
                {group.map((item, i) => (
                  <line key={i} x1={stemX(item)} x2={stemX(item)} y1={item.headY} y2={beamY} stroke="currentColor" strokeWidth={1.35} />
                ))}
                <line x1={x1} x2={x2} y1={beamY} y2={beamY} stroke="currentColor" strokeWidth={3.3} />
                {double ? (
                  <line x1={x1} x2={x2} y1={beamY + (up ? 6 : -6)} y2={beamY + (up ? 6 : -6)} stroke="currentColor" strokeWidth={3} />
                ) : null}
              </g>
            );
          })}
          {mark != null && placed[mark] && !placed[mark].g.rest ? (
            <g
              className="text-sage"
              style={{
                transform: `translate(${placed[mark].x}px, ${bottomY + 14}px)`,
                transition: "transform 160ms ease-out",
              }}
            >
              <line className="mark-pulse" x1={-9} x2={9} y1={0} y2={0} stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" />
            </g>
          ) : null}
          <line x1={width - 10} x2={width - 10} y1={bottomY - 4 * GAP} y2={bottomY} stroke="currentColor" strokeWidth={1.25} />
        </svg>
      </div>
      {caption ? <figcaption className="mt-2 text-sm leading-relaxed text-ink/70">{caption}</figcaption> : null}
    </figure>
  );
}

function GlyphShape({
  item,
  bottomY,
  beamed,
}: {
  item: {
    g: StaffData["glyphs"][number];
    x: number;
    showAcc: Spelled[];
    steps: number[];
    up: boolean;
    headY: number;
  };
  bottomY: number;
  beamed: boolean;
}) {
  const { g, x, showAcc, steps, up } = item;
  if (g.rest || g.pitches.length === 0) {
    const mid = yOf(4, bottomY);
    if (g.dur === "w") return <rect x={x - 8} y={yOf(6, bottomY)} width={14} height={5.5} fill="currentColor" />;
    if (g.dur === "h") return <rect x={x - 8} y={yOf(4, bottomY) - 5.5} width={14} height={5.5} fill="currentColor" />;
    if (g.dur === "q") return <QuarterRest x={x} y={mid} />;
    const flags = g.dur === "s" ? 2 : 1;
    return (
      <g>
        {Array.from({ length: flags }, (_, i) => (
          <g key={i} transform={`translate(0 ${i * 9})`}>
            <circle cx={x + 1} cy={mid + 5} r={3} fill="currentColor" />
            <path
              d={`M ${x + 1} ${mid + 3} C ${x + 10} ${mid - 6}, ${x + 3} ${mid - 12}, ${x - 3} ${mid - 17}`}
              fill="none"
              stroke="currentColor"
              strokeWidth={1.7}
            />
          </g>
        ))}
      </g>
    );
  }

  const stemX = up ? x + 6.4 : x - 6.4;
  const stemEnd = up ? item.headY - 32 : item.headY + 32;
  const flags = g.dur === "e" ? 1 : g.dur === "s" ? 2 : 0;
  const open = g.dur === "w" || g.dur === "h";

  return (
    <g>
      {g.pitches.map((p, i) => {
        const step = steps[i];
        const y = yOf(step, bottomY);
        const shifted = steps.some((other, j) => j !== i && Math.abs(other - step) === 1 && other < step);
        const cx = x + (shifted ? 11 : 0);
        return (
          <g key={`${p.letter}${p.octave}${i}`}>
            {ledgers(step).map((ls) => (
              <line key={ls} x1={cx - 12} x2={cx + 12} y1={yOf(ls, bottomY)} y2={yOf(ls, bottomY)} stroke="currentColor" strokeWidth={1.15} />
            ))}
            {showAcc.includes(p) ? <Accidental alter={p.alter} x={cx - 18} y={y} /> : null}
            <ellipse
              cx={cx}
              cy={y}
              rx={g.dur === "w" ? 8.2 : 6.8}
              ry={g.dur === "w" ? 5.1 : 4.7}
              transform={`rotate(-16 ${cx} ${y})`}
              fill={open ? "none" : "currentColor"}
              stroke="currentColor"
              strokeWidth={1.5}
            />
          </g>
        );
      })}
      {g.dur !== "w" && !beamed ? <line x1={stemX} x2={stemX} y1={item.headY} y2={stemEnd} stroke="currentColor" strokeWidth={1.35} /> : null}
      {!beamed && flags > 0
        ? Array.from({ length: flags }, (_, i) => {
            const yy = stemEnd + (up ? i * 7 : -i * 7);
            const d = up ? `M ${stemX} ${yy} c 9 2 13 11 1 17` : `M ${stemX} ${yy} c 9 -2 13 -11 1 -17`;
            return <path key={i} d={d} fill="none" stroke="currentColor" strokeWidth={1.7} />;
          })
        : null}
    </g>
  );
}
