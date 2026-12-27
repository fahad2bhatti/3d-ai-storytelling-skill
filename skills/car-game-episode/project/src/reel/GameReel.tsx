import React from "react";
import {
  AbsoluteFill, Audio, Easing, OffthreadVideo, Sequence, interpolate, spring,
  staticFile, useCurrentFrame, useVideoConfig,
} from "remotion";
import type { CarEpisode, Line, Step } from "./carGameEpisodes";
import { SpeedChart, Speedometer, GripMeter } from "./CarGraphics";

/** CAR GAME series: real gameplay + 3D shots (blender/render.sh) + motion graphics (CarGraphics.tsx) */
const FONT = "Inter, Helvetica, Arial, sans-serif";
const GOLD = "#FFC83D";
const SKY = "#7dd3fc";
const BUILDS = 9;



const clampOpts = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Clip: React.FC<{ ep: string; src: string; frames: number; pan?: [number, number]; zoom?: [number, number] }> = ({
  ep, src, frames, pan = [0, 0], zoom = [1, 1],
}) => {
  const frame = useCurrentFrame();
  const opts = { ...clampOpts, easing: Easing.inOut(Easing.sin) };
  const x = interpolate(frame, [0, frames], pan, opts);
  const z = interpolate(frame, [0, frames], zoom, opts);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <OffthreadVideo
        muted
        src={staticFile(`game/${ep}/${src}.mp4`)}
        style={{
          position: "absolute", height: "100%", left: "50%", maxWidth: "none",
          transform: `translateX(calc(-50% + ${x}px)) scale(${z})`,
        }}
      />
    </AbsoluteFill>
  );
};

/** Diagonal glowing before/after wipe */
const WIPE_AT = 6;
const Wipe: React.FC<{ before: React.ReactNode; after: React.ReactNode }> = ({ before, after }) => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [WIPE_AT, WIPE_AT + 18], [1400, -320], { ...clampOpts, easing: Easing.inOut(Easing.cubic) });
  const slant = 300;
  return (
    <>
      {before}
      <AbsoluteFill style={{ clipPath: `polygon(${x + slant}px 0, 1500px 0, 1500px 1920px, ${x}px 1920px)` }}>{after}</AbsoluteFill>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <line x1={x + slant} y1={0} x2={x} y2={1920} stroke="#fff" strokeWidth={26} opacity={0.35} style={{ filter: "blur(12px)" }} />
        <line x1={x + slant} y1={0} x2={x} y2={1920} stroke="#fffdf0" strokeWidth={6} />
      </svg>
    </>
  );
};

const StepCard: React.FC<{ step: Step; delay: number }> = ({ step, delay }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - delay, fps, config: { damping: 16, stiffness: 150 } });
  return (
    <div
      style={{
        position: "absolute", left: 52, bottom: 450, padding: "24px 32px 26px", borderRadius: 24,
        background: "rgba(16,17,26,0.86)", boxShadow: "0 18px 44px rgba(0,0,0,0.5)", fontFamily: FONT, color: "#fff",
        opacity: p, transform: `translateX(${(1 - p) * -60}px)`,
      }}
    >
      {step.build && (
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ fontSize: 24, fontWeight: 800, color: GOLD, letterSpacing: 1.5 }}>
            BUILD {step.build} / {BUILDS}
          </span>
          <div style={{ display: "flex", gap: 6 }}>
            {Array.from({ length: BUILDS }, (_, i) => (
              <span key={i} style={{ width: 24, height: 5, borderRadius: 9, background: i < step.build! ? GOLD : "rgba(255,255,255,0.25)" }} />
            ))}
          </div>
        </div>
      )}
      <div style={{ fontSize: 50, fontWeight: 800, marginTop: 8 }}>{step.title}</div>
      <div style={{ fontSize: 29, fontWeight: 500, color: "#d3d7e2", marginTop: 2 }}>{step.sub}</div>
    </div>
  );
};

const Caption: React.FC<{ line: Line; hot: string[] }> = ({ line, hot }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = line.text.split(" ");
  const span = line.frames - 24;
  const accent = line.speaker === "buddy" ? SKY : GOLD;
  return (
    <div
      style={{
        position: "absolute", top: 240, left: 70, right: 70, textAlign: "center", fontFamily: FONT, fontWeight: 900,
        fontSize: 60, lineHeight: 1.16, textShadow: "0 4px 18px rgba(0,0,0,0.75), 0 2px 4px rgba(0,0,0,0.8)",
      }}
    >
      {words.map((w, i) => {
        const p = spring({ frame: frame - 2 - (i / words.length) * span, fps, config: { damping: 13, stiffness: 210 } });
        return (
          <React.Fragment key={i}>
            <span
              style={{
                display: "inline-block", color: hot.includes(w) ? accent : "#fff",
                opacity: Math.min(1, p), transform: `translateY(${(1 - p) * 18}px) scale(${0.85 + 0.15 * p})`,
              }}
            >
              {w}
            </span>{" "}
          </React.Fragment>
        );
      })}
    </div>
  );
};

/** Poster-style title over the first shot */
const HookTitle: React.FC<{ hook: CarEpisode["hook"] }> = ({ hook }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const a = spring({ frame, fps, config: { damping: 11, stiffness: 190 } });
  const b = spring({ frame: frame - 7, fps, config: { damping: 11, stiffness: 190 } });
  const base = { fontFamily: FONT, fontWeight: 900, fontStyle: "italic", lineHeight: 1, textShadow: "0 8px 30px rgba(0,0,0,0.65)" } as const;
  return (
    <div style={{ position: "absolute", left: 60, right: 60, bottom: 470, transform: "rotate(-3deg)" }}>
      <div style={{ ...base, fontSize: 74, color: "#fff", opacity: a, transform: `translateX(${(1 - a) * -200}px)` }}>{hook[0]}</div>
      <div style={{ ...base, fontSize: 168, color: GOLD, letterSpacing: -5, transform: `scale(${1.5 - 0.5 * a})`, transformOrigin: "0 50%", opacity: a }}>
        {hook[1]}
      </div>
      <div
        style={{
          ...base, display: "inline-block", marginTop: 16, fontSize: 46, color: "#fff", background: "#e5342f", padding: "12px 24px",
          borderRadius: 10, textShadow: "none", opacity: b, transform: `translateX(${(1 - b) * -120}px)`,
        }}
      >
        {hook[2]}
      </div>
    </div>
  );
};

const EpisodeChip: React.FC<{ num: number }> = ({ num }) => (
  <div
    style={{
      position: "absolute", top: 172, left: 0, right: 0, textAlign: "center", fontFamily: FONT, fontSize: 26, fontWeight: 800,
      letterSpacing: 3, color: GOLD, textShadow: "0 2px 8px rgba(0,0,0,0.8)",
    }}
  >
    CAR GAME · EPISODE {num}
  </div>
);

const GasButton: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - 56, fps, config: { damping: 10, stiffness: 180 } });
  const press = interpolate(frame, [66, 69, 73], [0, 1, 0.4], clampOpts);
  return (
    <div
      style={{
        position: "absolute", right: 160, bottom: 470, width: 230, height: 170, borderRadius: 34, display: "flex", alignItems: "center",
        justifyContent: "center", fontFamily: FONT, fontSize: 64, fontWeight: 900, color: "#fff", background: press > 0.2 ? "#3ddc5a" : "rgba(35,140,60,0.92)",
        border: "5px solid rgba(255,255,255,0.75)", boxShadow: "0 18px 40px rgba(0,0,0,0.45)", opacity: Math.min(1, p),
        transform: `scale(${p * (1 - 0.1 * press)})`,
      }}
    >
      GAS
    </div>
  );
};

/** The real line from car.gd, before and after the fix */
const CodeCard: React.FC<{ fixed: boolean }> = ({ fixed }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - 4, fps, config: { damping: 16, stiffness: 150 } });
  const swap = fixed && frame > 24;
  const color = swap ? "#4ade80" : "#ff5c5c";
  return (
    <div
      style={{
        position: "absolute", left: 52, bottom: 450, padding: "26px 34px", borderRadius: 24, background: "rgba(13,15,24,0.92)",
        border: `3px solid ${color}`, boxShadow: "0 18px 44px rgba(0,0,0,0.5)", opacity: p, transform: `translateY(${(1 - p) * 50}px)`,
        fontFamily: "'DejaVu Sans Mono', Menlo, monospace", color: "#d6deeb",
      }}
    >
      <div style={{ fontSize: 24, color: "#8b95a9" }}>car.gd</div>
      <div style={{ fontSize: 36, marginTop: 8 }}>center_of_mass.y =</div>
      <div style={{ fontSize: 88, fontWeight: 700, color, lineHeight: 1.15 }}>{swap ? " 0.22" : "-0.45"} m</div>
    </div>
  );
};

const Shot: React.FC<{ ep: CarEpisode; line: Line; index: number }> = ({ ep, line, index }) => {
  const frame = useCurrentFrame();
  const v = ep.visuals[index];
  const whip = index === 0 ? 0 : interpolate(frame, [0, 5], [index % 2 ? 200 : -200, 0], { ...clampOpts, easing: Easing.out(Easing.cubic) });
  const main = v.graphic === "chart" ? <SpeedChart frames={line.frames} /> : <Clip ep={ep.id} src={v.src} frames={line.frames} pan={v.pan} zoom={v.zoom} />;
  const newBuild = v.before ? WIPE_AT + 14 : 6;
  return (
    <AbsoluteFill style={{ background: "#0b0817" }}>
      <Audio src={staticFile(`voice/${ep.id}/line_${String(index).padStart(2, "0")}.mp3`)} />
      {index > 0 && <Audio src={staticFile("sfx/whoosh.wav")} volume={0.24} />}
      {v.before && (
        <Sequence from={WIPE_AT}>
          <Audio src={staticFile("sfx/whoosh.wav")} volume={0.35} />
        </Sequence>
      )}
      {v.step && (
        <Sequence from={newBuild}>
          <Audio src={staticFile("sfx/pop.wav")} volume={0.22} />
        </Sequence>
      )}
      <AbsoluteFill style={{ transform: `translateX(${whip}px) scale(${1 + Math.abs(whip) / 500})`, filter: whip ? `blur(${Math.abs(whip) / 22}px)` : undefined }}>
        {v.before ? <Wipe before={<Clip ep={ep.id} src={v.before} frames={line.frames} />} after={main} /> : main}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(6,4,16,0.62) 0%, rgba(6,4,16,0) 30%)" }} />
      {v.step && <StepCard step={v.step} delay={newBuild} />}
      {index === 0 ? <HookTitle hook={ep.hook} /> : <EpisodeChip num={ep.num} />}
      {v.graphic === "speed" && <Speedometer frames={line.frames} />}
      {v.graphic === "grip" && <GripMeter />}
      {v.overlay === "gas" && <GasButton />}
      {(v.overlay === "code" || v.overlay === "fixed") && <CodeCard fixed={v.overlay === "fixed"} />}
      <Caption line={line} hot={v.hot} />
    </AbsoluteFill>
  );
};

export const GameReel: React.FC<{ ep: CarEpisode }> = ({ ep }) => (
  <AbsoluteFill>
    {ep.lines.map((l, i) => (
      <Sequence key={i} from={l.start} durationInFrames={l.frames}>
        <Shot ep={ep} line={l} index={i} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
