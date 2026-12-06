import React from "react";
import {
  AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, spring,
  staticFile, useCurrentFrame, useVideoConfig,
} from "remotion";
import * as simpleIcons from "simple-icons";
import type { Line, Episode } from "./types";
import { Alive, envAt } from "./Alive";
import { BrollScene } from "./BrollScenes";

const FONT = "Inter, Helvetica, Arial, sans-serif";

const IMG_W = 1438;
const IMG_H = 2576;

const FAHAD_MOUTH = { x: 638, y: 1170 };
const CLOUD_MOUTH = { x: 505, y: 1962 };

// Instagram Reels safe zone (1080x1920). Caption/username/audio cover the bottom,
// like/comment buttons cover the right side, header covers the top.
const SAFE_DEBUG = false;   // true = show red zones in Studio, false before final render
const SAFE_TOP = 240;      // subtitle starts below this
const IG_BOTTOM = 420;     // Instagram UI height at the bottom
const IG_RIGHT = 130;      // Instagram buttons width on the right
const CARD_BOTTOM = 560;   // info card distance from bottom (sits on Fahad's chest)
const CARD_RIGHT = IG_RIGHT;

const SHOTS = {
  medium: { fx: 0.45, fy: 0.52, z: 1.45 },
  wide:   { fx: 0.50, fy: 0.53, z: 1.04 },
  open:   { fx: 0.50, fy: 0.56, z: 1.10 },
  face:   { fx: 0.43, fy: 0.48, z: 1.42 },
  buddy:  { fx: 0.33, fy: 0.72, z: 1.85 },
} as const;

const MOVES = [
  { z0: 0.98, z1: 1.03, dx: 0 },
  { z0: 1.03, z1: 0.98, dx: 0 },
  { z0: 0.98, z1: 1.03, dx: 0.012 },
  { z0: 1.03, z1: 0.98, dx: -0.012 },
];

const NAMED_MOVES: Record<string, { z0: number; z1: number; dx: number }> = {
  push:   { z0: 0.98, z1: 1.04, dx: 0 },
  pull:   { z0: 1.04, z1: 0.98, dx: 0 },
  driftR: { z0: 1.00, z1: 1.02, dx: 0.014 },
  driftL: { z0: 1.00, z1: 1.02, dx: -0.014 },
  hold:   { z0: 1.00, z1: 1.00, dx: 0 },
};

// Podcast-style 3D camera angles per shot (subtle perspective & turn without breaking safe zones)
const SHOT_ANGLES: Record<keyof typeof SHOTS, { ry0: number; ry1: number; rz: number }> = {
  open:   { ry0: 0,    ry1: 0,    rz: 0 },
  wide:   { ry0: -1.2, ry1: 0.6,  rz: 0 },
  medium: { ry0: -3.2, ry1: 0.8,  rz: -0.35 },
  face:   { ry0: 3.6,  ry1: -0.6, rz: 0.45 },
  buddy:  { ry0: 4.2,  ry1: 1.0,  rz: -0.5 },
};

const ICON_LABELS: Record<string, string> = {
  Googleadmob: "AdMob",
  Googleplay: "Google Play",
  Android: "Android",
  Apple: "iOS",
  Flutter: "Flutter",
  Dart: "Dart",
  Firebase: "Firebase",
  Supabase: "Supabase",
  Sqlite: "SQLite",
  Google: "Google",
  Posthog: "PostHog",
  Mixpanel: "Mixpanel",
  Sentry: "Sentry",
};

const clamp = (v: number, max: number) => Math.max(-max, Math.min(max, v));

const shotKeyOf = (shotName: Line["shot"]): keyof typeof SHOTS => {
  const raw = (typeof (shotName as unknown) === "object" && shotName !== null
    ? (shotName as unknown as { shot?: string }).shot
    : String(shotName ?? "")) as keyof typeof SHOTS;
  return raw in SHOTS ? raw : "wide";
};

// camera state of a shot at progress p (0..1) of its line
const cam = (line: Pick<Line, "shot" | "move">, idx: number, p: number) => {
  const key = shotKeyOf(line.shot);
  const shot = SHOTS[key];
  const move = (line.move && NAMED_MOVES[line.move]) || MOVES[((idx % MOVES.length) + MOVES.length) % MOVES.length];
  return {
    key,
    s: shot.z * (move.z0 + (move.z1 - move.z0) * p),
    fx: shot.fx + move.dx * p,
    fy: shot.fy,
  };
};

/* ---------- Exact Lip-Sync Mouth ---------- */
const Mouth: React.FC<{
  open: number; x: number; y: number; w: number; h: number;
  color: string; tongue: string; round?: boolean;
}> = ({ open, x, y, w, h, color, tongue, round }) => {
  if (open < 0.05) return null;
  const o = Math.min(1, open);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w * (1 - 0.18 * o),
        height: Math.max(5, h * o),
        transform: "translateX(-50%)",
        background: color,
        borderRadius: round ? "50%" : "40% 40% 55% 55% / 22% 22% 78% 78%",
        overflow: "hidden",
        boxShadow: "inset 0 -3px 6px rgba(0,0,0,0.35)",
        filter: "blur(0.4px)",
      }}
    >
      <div
        style={{
          position: "absolute",
          bottom: -2,
          left: "22%",
          width: "56%",
          height: "36%",
          borderRadius: "50%",
          background: tongue,
        }}
      />
    </div>
  );
};

/* ---------- Fixed-size Top Subtitle Box + Podcast Speaker Pill ---------- */
const Subtitle: React.FC<{ line: Line }> = ({ line }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 190 } });
  const words = line.text.split(" ");
  const span = Math.max(10, line.frames - 14);
  const len = line.text.length;
  const fontSize = len > 80 ? 36 : len > 55 ? 40 : 46;
  const env = envAt(line.amp, frame, 3);
  const isBuddy = line.speaker === "buddy";
  const accent = isBuddy ? "#38bdf8" : "#FFC83D";

  return (
    <div
      style={{
        position: "absolute",
        top: SAFE_TOP,
        left: 56,
        right: 56,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
      }}
    >
      {(line.scene || line.move) && (
        <div
          style={{
            marginBottom: -14,
            zIndex: 2,
            background: "#0f1426",
            border: `1.5px solid ${accent}88`,
            borderRadius: 999,
            padding: "4px 16px",
            display: "flex",
            alignItems: "center",
            gap: 8,
            boxShadow: `0 6px 18px rgba(0,0,0,0.45)`,
            opacity: pop,
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: accent,
              boxShadow: `0 0 10px ${accent}`,
            }}
          />
          <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: 16, letterSpacing: 1.2, color: accent }}>
            {isBuddy ? "CLOUDY" : "FAHAD"}
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 3, height: 14 }}>
            {[0.5, 0.95, 0.7, 0.45].map((m, i) => (
              <span
                key={i}
                style={{
                  width: 3,
                  height: 4 + env * 11 * m,
                  borderRadius: 999,
                  background: accent,
                }}
              />
            ))}
          </div>
        </div>
      )}

      <div
        style={{
          width: "100%",
          height: 170,
          boxSizing: "border-box",
          background: "rgba(18, 12, 32, 0.86)",
          backdropFilter: "blur(8px)",
          color: "#fff",
          fontFamily: FONT,
          fontWeight: 800,
          fontSize,
          lineHeight: 1.28,
          textAlign: "center",
          padding: "16px 30px 12px",
          borderRadius: 30,
          border: "1.5px solid rgba(255,255,255,0.16)",
          opacity: pop,
          transform: `scale(${0.95 + 0.05 * pop})`,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignContent: "center",
          alignItems: "center",
          overflow: "hidden",
        }}
      >
        {words.map((w, i) => {
          const at = 2 + Math.floor((i / words.length) * span * 0.82);
          const p = spring({ frame: frame - at, fps, config: { damping: 16, stiffness: 220 } });
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                marginRight: i < words.length - 1 ? 12 : 0,
                opacity: p,
                transform: `translateY(${(1 - p) * 8}px)`,
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ---------- Icon Tile ---------- */
const LogoTile: React.FC<{ name: string; delay: number }> = ({ name, delay }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const icon = (simpleIcons as unknown as Record<string, { path: string; hex: string } | undefined>)["si" + name];
  const pop = spring({ frame: frame - delay, fps, config: { damping: 12, stiffness: 180 } });
  const label = ICON_LABELS[name] ?? name;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        transform: `scale(${pop})`,
        opacity: pop,
      }}
    >
      <div
        style={{
          width: 70,
          height: 70,
          borderRadius: 18,
          background: "#FFFFFF",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 6px 16px rgba(0,0,0,0.35)",
        }}
      >
        {icon ? (
          <svg viewBox="0 0 24 24" width={40} height={40}>
            <path d={icon.path} fill={`#${icon.hex}`} />
          </svg>
        ) : (
          <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: 16, color: "#111" }}>{label}</span>
        )}
      </div>
      <span style={{ marginTop: 5, fontFamily: FONT, fontWeight: 700, fontSize: 16, color: "#E2E8F0" }}>
        {label}
      </span>
    </div>
  );
};

/* ---------- Compact horizontal info card (supports rise / slide / pop / stamp) ---------- */
const InfoCard: React.FC<{ line: Line }> = ({ line }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const card = line.card!;
  const anim = line.cardAnim ?? "rise";
  const appear = spring({
    frame: frame - 5,
    fps,
    config: anim === "stamp" ? { damping: 11, stiffness: 220 } : { damping: 15, stiffness: 160 },
  });
  const fadeOut = interpolate(frame, [line.frames - 8, line.frames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const hasLogos = !!card.logos && card.logos.length > 0;

  let transform = `translateY(${(1 - appear) * 50}px) scale(${0.94 + 0.06 * appear})`;
  let transformOrigin = "50% 50%";
  if (anim === "slide") {
    transform = `translateX(${(1 - appear) * -90}px)`;
  } else if (anim === "pop") {
    transformOrigin = "0% 50%";
    transform = `scale(${0.82 + 0.18 * appear})`;
  } else if (anim === "stamp") {
    transform = `scale(${1.18 - 0.18 * appear})`;
  }

  return (
    <div
      style={{
        position: "absolute",
        left: 48,
        right: CARD_RIGHT,
        bottom: CARD_BOTTOM,
        opacity: Math.min(1, appear) * fadeOut,
        transform,
        transformOrigin,
        background: "rgba(22, 16, 38, 0.92)",
        backdropFilter: "blur(12px)",
        border: "1.5px solid rgba(255,255,255,0.18)",
        borderLeft: "8px solid #FFC83D",
        boxShadow: "0 16px 40px rgba(0,0,0,0.6)",
        borderRadius: 30,
        padding: "18px 26px",
        display: "flex",
        alignItems: "center",
        gap: 22,
        fontFamily: FONT,
      }}
    >
      {hasLogos && (
        <div style={{ display: "flex", gap: 14, flexShrink: 0 }}>
          {card.logos!.map((l, i) => (
            <LogoTile key={l} name={l} delay={8 + i * 5} />
          ))}
        </div>
      )}
      <div style={{ flex: 1, textAlign: hasLogos ? "left" : "center" }}>
        {card.badge && (
          <div
            style={{
              display: "inline-block",
              background: "#FFC83D",
              color: "#1a1030",
              fontWeight: 800,
              fontSize: 18,
              padding: "3px 12px",
              borderRadius: 999,
              marginBottom: 6,
            }}
          >
            {card.badge}
          </div>
        )}
        <div style={{ fontWeight: 900, fontSize: 40, color: "#FFC83D", lineHeight: 1.12 }}>{card.title}</div>
        {card.sub && (
          <div style={{ fontWeight: 600, fontSize: 28, color: "#E2E8F0", marginTop: 4, lineHeight: 1.2 }}>
            {card.sub}
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------- Character Stage (shared by Fullscreen Podcast Shots and B-Roll PiP) ---------- */
const CharacterStage: React.FC<{ line: Line; amp: number }> = ({ line, amp }) => {
  const fahadTalking = line.speaker === "fahad" ? amp : 0;
  const buddyTalking = line.speaker === "buddy" ? amp : 0;

  return (
    <>
      <Img src={staticFile("char.jpeg")} style={{ width: IMG_W, height: IMG_H, display: "block" }} />
      <Alive line={line as unknown as React.ComponentProps<typeof Alive>["line"]} />

      {buddyTalking > 0 && (
        <div
          style={{
            position: "absolute",
            left: CLOUD_MOUTH.x - 420,
            top: CLOUD_MOUTH.y - 420,
            width: 840,
            height: 840,
            borderRadius: "50%",
            background: "radial-gradient(circle, rgba(130,210,255,0.55) 0%, rgba(130,210,255,0) 65%)",
            opacity: Math.min(1, buddyTalking) * 0.8,
            mixBlendMode: "screen",
          }}
        />
      )}

      <Mouth
        open={fahadTalking}
        x={FAHAD_MOUTH.x}
        y={FAHAD_MOUTH.y}
        w={52}
        h={28}
        color="#2a0d0b"
        tongue="#a8453f"
      />
      <Mouth
        open={buddyTalking}
        x={CLOUD_MOUTH.x}
        y={CLOUD_MOUTH.y}
        w={46}
        h={36}
        color="#0b0d16"
        tongue="#d9606b"
        round
      />
    </>
  );
};

/* ---------- Podcast PiP Host Cam (used during B-roll cutaway scenes) ---------- */
const PodcastPipCam: React.FC<{ line: Line; amp: number }> = ({ line, amp }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: frame - 3, fps, config: { damping: 14, stiffness: 170 } });
  const env = envAt(line.amp, frame, 4);
  const pipSize = 186;
  const pipScale = 0.42 * (1 + 0.03 * env);
  const focusX = line.speaker === "buddy" ? 505 : 644;
  const focusY = line.speaker === "buddy" ? 1910 : 1085;
  const accent = line.speaker === "buddy" ? "#38bdf8" : "#FFC83D";

  return (
    <div
      style={{
        position: "absolute",
        right: IG_RIGHT + 18,
        bottom: IG_BOTTOM + 22,
        width: pipSize,
        height: pipSize,
        borderRadius: "50%",
        overflow: "hidden",
        border: `4px solid ${accent}`,
        boxShadow: `0 16px 36px rgba(0,0,0,0.7), 0 0 28px ${accent}44`,
        backgroundColor: "#120a24",
        opacity: pop,
        transform: `scale(${0.8 + 0.2 * pop}) rotateY(${Math.sin(frame * 0.08) * 4}deg)`,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: pipSize / 2 - focusX * pipScale,
          top: pipSize / 2 - focusY * pipScale,
          width: IMG_W,
          height: IMG_H,
          transform: `scale(${pipScale})`,
          transformOrigin: "0 0",
        }}
      >
        <CharacterStage line={line} amp={amp} />
      </div>
    </div>
  );
};

/* ---------- Scene ---------- */
const Scene: React.FC<{
  line: Line;
  prev: Line | null;
  index: number;
  epNum: number;
  totalLines: number;
}> = ({ line, prev, index, epNum, totalLines }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();

  const p = interpolate(frame, [0, line.frames], [0, 1], {
    easing: Easing.inOut(Easing.sin),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // camera glides from the previous line's end shot into this one (or crisp podcast cut when scene changes)
  const cur = cam(line, index, p);
  let c: { key: keyof typeof SHOTS; s: number; fx: number; fy: number } = cur;
  const hardCut = !!prev?.scene || !!line.scene;
  if (prev && !hardCut) {
    const from = cam(prev, index - 1, 1);
    const e = spring({ frame, fps, config: { damping: 20, stiffness: 110, mass: 0.8 } });
    c = {
      key: cur.key,
      s: from.s + (cur.s - from.s) * e,
      fx: from.fx + (cur.fx - from.fx) * e,
      fy: from.fy + (cur.fy - from.fy) * e,
    };
  }

  const gf = line.start + frame;
  const env = envAt(line.amp, frame, 5);
  // gentle punch-in with the voice + slow idle sway
  const s = c.s * (1 + 0.012 * env + 0.003 * Math.sin(gf / 38));
  const tx = clamp((0.5 - c.fx) * width * s, ((s - 1) * width) / 2);
  const ty = clamp((0.5 - c.fy) * height * s, ((s - 1) * height) / 2);

  // Podcast-style 3D head/camera turn & voice nod
  const ang = SHOT_ANGLES[c.key] ?? SHOT_ANGLES.wide;
  const use3D = !!(line.move || line.scene || line.cardAnim);
  const turnEase = spring({ frame, fps, config: { damping: 18, stiffness: 95 } });
  const ry = use3D ? ang.ry0 + (ang.ry1 - ang.ry0) * turnEase + Math.sin(gf * 0.045) * 1.1 : 0;
  const rx = use3D ? env * 1.4 + Math.cos(gf * 0.04) * 0.6 : 0;
  const rz = use3D ? ang.rz * turnEase : 0;
  const buddyBounce = use3D && line.speaker === "buddy" ? -env * 6 : 0;

  const amp = line.amp[frame] ?? 0;
  const base = width / IMG_W;
  const topOffset = (height - IMG_H * base) / 2;

  const hasEnhancedDesign = !!(line.scene || line.move || line.cardAnim);
  const angleChanged = !!prev && (prev.speaker !== line.speaker || prev.scene !== line.scene);
  const showChime = hasEnhancedDesign && (line.emote === "idea" || line.emote === "happy" || index === totalLines - 1);
  const showPop = hasEnhancedDesign && ((!!line.card && !line.scene) || !!line.emote);

  // demo2.mp4-style fast 4-frame whip transition when cutting into/out of a B-roll scene
  const whipX = hardCut
    ? interpolate(frame, [0, 5], [line.scene ? 220 : -180, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.out(Easing.cubic),
      })
    : 0;
  const whipBlur = hardCut
    ? interpolate(frame, [0, 4], [8, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: "#120a24" }}>
      <Audio
        src={staticFile(`voice/ep${String(epNum).padStart(2, "0")}/line_${String(index).padStart(2, "0")}.mp3`)}
      />

      {hasEnhancedDesign && angleChanged && (
        <Audio src={staticFile("sfx/whoosh.wav")} volume={0.24} />
      )}
      {showPop && (
        <Sequence from={5} durationInFrames={12}>
          <Audio src={staticFile("sfx/pop.wav")} volume={0.22} />
        </Sequence>
      )}
      {showChime && (
        <Sequence from={8} durationInFrames={18}>
          <Audio src={staticFile("sfx/chime.wav")} volume={0.26} />
        </Sequence>
      )}
      {line.scene && (
        <>
          <Sequence from={6} durationInFrames={8}>
            <Audio src={staticFile("sfx/type.wav")} volume={0.18} />
          </Sequence>
          <Sequence from={16} durationInFrames={8}>
            <Audio src={staticFile("sfx/type.wav")} volume={0.16} />
          </Sequence>
        </>
      )}

      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: whipX ? `translateX(${whipX}px) scaleX(${1 + Math.abs(whipX) * 0.0008})` : undefined,
          filter: whipBlur > 0.2 ? `blur(${whipBlur}px)` : undefined,
        }}
      >
        {line.scene ? (
          <BrollScene line={line}>
            <PodcastPipCam line={line} amp={amp} />
          </BrollScene>
        ) : (
          <>
            <div
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                width,
                height,
                transform: `perspective(1400px) translate(${tx}px, ${ty + buddyBounce}px) scale(${use3D ? s * 1.03 : s}) rotateY(${ry}deg) rotateX(${rx}deg) rotateZ(${rz}deg)`,
                transformOrigin: "50% 50%",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: topOffset,
                  width: IMG_W,
                  height: IMG_H,
                  transform: `scale(${base})`,
                  transformOrigin: "0 0",
                }}
              >
                <CharacterStage line={line} amp={amp} />
              </div>
            </div>

            <AbsoluteFill
              style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(10,5,25,0.55) 100%)" }}
            />
          </>
        )}
      </div>

      <Subtitle line={line} />
      {line.card && !line.scene && <InfoCard line={line} />}
    </AbsoluteFill>
  );
};

/* ---------- Episode Title Chip ---------- */
const TitleChip: React.FC<{ ep: Episode }> = ({ ep }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const inP = spring({ frame, fps, config: { damping: 15, stiffness: 140 } });
  const out = interpolate(frame, [60, 75], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div
      style={{
        position: "absolute",
        top: 170,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        opacity: inP * out,
        transform: `translateY(${(1 - inP) * -20}px)`,
      }}
    >
      <div
        style={{
          background: "#FFC83D",
          color: "#1a1030",
          fontFamily: FONT,
          fontWeight: 800,
          fontSize: 26,
          padding: "7px 20px",
          borderRadius: 999,
        }}
      >
        {`EP ${String(ep.num).padStart(2, "0")} \u00B7 ${ep.title}`}
      </div>
    </div>
  );
};

const SafeGuide: React.FC = () => (
  <>
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: SAFE_TOP - 10, background: "rgba(255,0,0,0.22)" }} />
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: IG_BOTTOM, background: "rgba(255,0,0,0.22)" }} />
    <div style={{ position: "absolute", right: 0, width: IG_RIGHT - 10, top: SAFE_TOP - 10, bottom: IG_BOTTOM, background: "rgba(255,0,0,0.16)" }} />
  </>
);

export const Reel: React.FC<{ ep: Episode }> = ({ ep }) => (
  <AbsoluteFill style={{ backgroundColor: "#120a24" }}>
    {ep.lines.map((l, i) => (
      <Sequence key={i} from={l.start} durationInFrames={l.frames}>
        <Scene
          line={l}
          prev={i > 0 ? ep.lines[i - 1] : null}
          index={i}
          epNum={ep.num}
          totalLines={ep.lines.length}
        />
      </Sequence>
    ))}
    <TitleChip ep={ep} />
    {SAFE_DEBUG && <SafeGuide />}
  </AbsoluteFill>
);
