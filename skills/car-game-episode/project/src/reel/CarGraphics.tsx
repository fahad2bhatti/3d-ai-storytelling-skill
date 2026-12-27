import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

const FONT = "Inter, Helvetica, Arial, sans-serif";
const GOLD = "#FFC83D";
const SKY = "#7dd3fc";
const RED = "#ff4d4d";
const clampOpts = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const polar = (cx: number, cy: number, r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
};

/** Speeds read off the HUD of recording 6431, spread over the sped-up clip */
const SPEEDS = [61, 134, 178, 233, 282, 318, 347];
export const Speedometer: React.FC<{ frames: number }> = ({ frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 13, stiffness: 160 } });
  const v = interpolate(frame, SPEEDS.map((_, i) => (i / (SPEEDS.length - 1)) * (frames - 6)), SPEEDS, clampOpts);
  const deg = (x: number) => 150 + (x / 360) * 240;
  const C = 270;
  const R = 215;
  const [ex, ey] = polar(C, C, R, deg(v));
  const [sx, sy] = polar(C, C, R, 150);
  const color = v > 300 ? RED : GOLD;
  const shake = v > 300 ? Math.sin(frame * 2.3) * 4 : 0;
  const [nx, ny] = polar(C, C, 160, deg(v));
  return (
    <div style={{ position: "absolute", left: 215 + shake, bottom: 440, transform: `scale(${pop})`, opacity: Math.min(1, pop) }}>
      <svg width={540} height={500} viewBox="0 0 540 500">
        <circle cx={C} cy={C} r={250} fill="rgba(10,12,22,0.84)" />
        {Array.from({ length: 10 }, (_, i) => {
          const on = v >= i * 40;
          const [x1, y1] = polar(C, C, 182, deg(i * 40));
          const [x2, y2] = polar(C, C, 198, deg(i * 40));
          const [tx, ty] = polar(C, C, 156, deg(i * 40));
          return (
            <g key={i}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={on ? "#fff" : "#5b6478"} strokeWidth={5} />
              <text x={tx} y={ty + 7} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={20} fill={on ? "#fff" : "#5b6478"}>
                {i * 40}
              </text>
            </g>
          );
        })}
        <path
          d={`M ${sx} ${sy} A ${R} ${R} 0 ${deg(v) - 150 > 180 ? 1 : 0} 1 ${ex} ${ey}`}
          fill="none" stroke={color} strokeWidth={20} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 14px ${color})` }}
        />
        <line x1={C} y1={C} x2={nx} y2={ny} stroke={color} strokeWidth={8} strokeLinecap="round" />
        <circle cx={C} cy={C} r={16} fill="#fff" />
        <text x={C} y={C + 118} textAnchor="middle" fontFamily={FONT} fontWeight={900} fontSize={112} fill="#fff">
          {Math.round(v)}
        </text>
        <text x={C} y={C + 160} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={28} fill={color} letterSpacing={3}>
          KM/H
        </text>
      </svg>
    </div>
  );
};

/** Illustration, not telemetry: so it carries no number */
export const GripMeter: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 170 } });
  const left = interpolate(frame, [8, 30], [12, 0], { ...clampOpts, easing: Easing.in(Easing.quad) });
  const gone = spring({ frame: frame - 30, fps, config: { damping: 9, stiffness: 210 } });
  return (
    <div style={{ position: "absolute", left: 60, bottom: 470, fontFamily: FONT, opacity: pop, transform: `translateX(${(1 - pop) * -80}px)` }}>
      <div style={{ fontSize: 40, fontWeight: 900, color: "#fff", letterSpacing: 4, textShadow: "0 3px 12px rgba(0,0,0,0.8)" }}>GRIP</div>
      <div style={{ display: "flex", gap: 8, marginTop: 10, padding: 12, borderRadius: 16, background: "rgba(10,12,22,0.8)" }}>
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} style={{ width: 40, height: 64, borderRadius: 6, background: i < left ? (left < 5 ? RED : "#4ade80") : "rgba(255,255,255,0.12)" }} />
        ))}
      </div>
      <div
        style={{
          position: "absolute", left: 130, top: 48, fontSize: 104, fontWeight: 900, fontStyle: "italic", color: RED, whiteSpace: "nowrap",
          WebkitTextStroke: "3px #fff", opacity: Math.min(1, gone), transform: `rotate(-7deg) scale(${2 - gone})`,
        }}
      >
        GONE!
      </div>
    </div>
  );
};

/** car.gd: downforce = 3.5 * v^2 newtons on a 1300 kg car, shown as a multiple of its weight */
const load = (kmh: number) => (3.5 * (kmh / 3.6) ** 2) / (1300 * 9.81);
export const SpeedChart: React.FC<{ frames: number }> = ({ frames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const v = interpolate(frame, [6, frames - 16], [0, 300], { ...clampOpts, easing: Easing.inOut(Easing.quad) });
  const X = (k: number) => 110 + (k / 300) * 730;
  const Y = (l: number) => 760 - (l / 2) * 620;
  const pts = Array.from({ length: 61 }, (_, i) => (i / 60) * v).map((k) => `${X(k)},${Y(load(k))}`);
  const squash = load(v) * 7;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 45% 40%, #16264a 0%, #070a16 70%)", fontFamily: FONT }}>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {Array.from({ length: 28 }, (_, i) => {
          const y = 80 + i * 66;
          const x = 1200 - ((frame * (22 + (i % 5) * 7) * (0.3 + v / 300) + i * 311) % 1500);
          return <line key={i} x1={x} y1={y} x2={x + 90 + (i % 4) * 50} y2={y} stroke={SKY} strokeWidth={3} opacity={0.13} />;
        })}
      </svg>
      <svg width={950} height={860} viewBox="0 0 950 860" style={{ position: "absolute", left: 30, top: 500 }}>
        {[0, 1, 2].map((l) => (
          <g key={l}>
            <line x1={110} x2={860} y1={Y(l)} y2={Y(l)} stroke="#fff" strokeOpacity={l ? 0.14 : 0.5} strokeWidth={3} strokeDasharray={l ? "8 10" : undefined} />
            <text x={92} y={Y(l) + 11} textAnchor="end" fontWeight={800} fontSize={32} fill="#aab4c8">{l}×</text>
          </g>
        ))}
        {[100, 200, 300].map((k) => (
          <text key={k} x={X(k)} y={812} textAnchor="middle" fontWeight={800} fontSize={32} fill="#aab4c8">{k}</text>
        ))}
        <text x={X(0)} y={812} textAnchor="middle" fontWeight={700} fontSize={28} fill="#aab4c8">km/h</text>
        <text x={118} y={46} fontWeight={800} fontSize={30} fill="#aab4c8">push down, × the car&apos;s own weight</text>
        <polygon points={`${X(0)},${Y(0)} ${pts.join(" ")} ${X(v)},${Y(0)}`} fill={GOLD} opacity={0.18} />
        <polyline points={pts.join(" ")} fill="none" stroke={GOLD} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 12px ${GOLD})` }} />
        {[150, 300].map((k) => {
          const at = 6 + (frames - 22) * (k === 150 ? 0.5 : 0.97);
          const p = spring({ frame: frame - at, fps, config: { damping: 11, stiffness: 190 } });
          return (
            <g key={k} transform={`translate(${X(k)} ${Y(load(k))}) scale(${p})`}>
              <circle r={16} fill="#fff" />
              <rect x={-190} y={-88} width={168} height={72} rx={18} fill={k === 300 ? RED : "#1d2b4d"} />
              <text x={-106} y={-38} textAnchor="middle" fontWeight={900} fontSize={42} fill="#fff">{load(k).toFixed(1)}×</text>
            </g>
          );
        })}
        <g transform={`translate(${X(v)} ${Y(0) - 4}) scale(1 ${1 - squash / 60})`}>
          <path d="M-62 0 L-60 -20 L-26 -26 L-6 -46 L26 -46 L42 -24 L62 -18 L62 0 Z" fill="#2f6bff" stroke="#fff" strokeWidth={3} />
          <circle cx={-36} cy={0} r={12} fill="#111" stroke="#fff" strokeWidth={3} />
          <circle cx={38} cy={0} r={12} fill="#111" stroke="#fff" strokeWidth={3} />
        </g>
      </svg>
    </AbsoluteFill>
  );
};
