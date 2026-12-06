import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import * as simpleIcons from "simple-icons";
import type { Line } from "./types";

const FONT = "Inter, Helvetica, Arial, sans-serif";

const SiIcon: React.FC<{ name: string; size?: number; color?: string; onDark?: boolean }> = ({
  name,
  size = 28,
  color,
  onDark = false,
}) => {
  const icon = (simpleIcons as unknown as Record<string, { path: string; hex: string } | undefined>)[
    "si" + name
  ];
  if (!icon) return null;
  let fill = color ?? `#${icon.hex}`;
  if (!color && onDark) {
    const r = parseInt(icon.hex.slice(0, 2), 16);
    const g = parseInt(icon.hex.slice(2, 4), 16);
    const b = parseInt(icon.hex.slice(4, 6), 16);
    if (0.299 * r + 0.587 * g + 0.114 * b < 90) {
      fill = "#f8fafc";
    }
  }
  return (
    <svg viewBox="0 0 24 24" width={size} height={size}>
      <path d={icon.path} fill={fill} />
    </svg>
  );
};

/* ---------- Dark Grid Studio Backdrop (demo.mp4 style) ---------- */
const DarkGridBackdrop: React.FC<{ accent: string; secondary?: string }> = ({
  accent,
  secondary = "#3b82f6",
}) => {
  const frame = useCurrentFrame();
  const drift = interpolate(frame, [0, 180], [0, 40], { extrapolateRight: "extend" });
  const pulse = 0.75 + 0.25 * Math.sin(frame * 0.08);

  return (
    <AbsoluteFill style={{ backgroundColor: "#06070d", overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          inset: -80,
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          backgroundPosition: `${drift * 0.3}px ${drift * 0.5}px`,
          maskImage: "radial-gradient(ellipse at 48% 50%, #000 35%, transparent 88%)",
          WebkitMaskImage: "radial-gradient(ellipse at 48% 50%, #000 35%, transparent 88%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: "12%",
          top: "30%",
          width: 620,
          height: 620,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${accent} 0%, transparent 68%)`,
          opacity: 0.26 * pulse,
          filter: "blur(40px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          right: "8%",
          bottom: "24%",
          width: 520,
          height: 520,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${secondary} 0%, transparent 68%)`,
          opacity: 0.2 * pulse,
          filter: "blur(44px)",
        }}
      />
    </AbsoluteFill>
  );
};

/* ---------- Scene 1: Analytics Funnel (Drop-off Visualization) ---------- */
const AnalyticsFunnelScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardIn = spring({ frame: frame - 2, fps, config: { damping: 14, stiffness: 160 } });

  const steps = [
    { label: "App Opens", pct: 100, color: "#38bdf8", tag: "1,000 users" },
    { label: "Onboarding", pct: 68, color: "#818cf8", tag: "680 users" },
    { label: "Signup Complete", pct: 20, color: "#f43f5e", tag: "-80% DROP-OFF" },
  ];

  const alertPop = spring({ frame: frame - 28, fps, config: { damping: 11, stiffness: 200 } });

  return (
    <div
      style={{
        width: "100%",
        display: "flex",
        flexDirection: "column",
        gap: 22,
        fontFamily: FONT,
        opacity: cardIn,
        translate: `0px ${(1 - cardIn) * 32}px`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div
          style={{
            fontSize: 20,
            fontWeight: 800,
            letterSpacing: 2.2,
            color: "#94a3b8",
            textTransform: "uppercase",
          }}
        >
          EVENT FUNNEL · LIVE TRACE
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          {["Firebase", "Posthog"].map((tool, idx) => {
            const p = spring({ frame: frame - (6 + idx * 6), fps, config: { damping: 14, stiffness: 180 } });
            return (
              <div
                key={tool}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "7px 14px",
                  borderRadius: 999,
                  background: "rgba(255,255,255,0.08)",
                  border: "1px solid rgba(255,255,255,0.14)",
                  scale: String(p),
                  opacity: p,
                }}
              >
                <SiIcon name={tool} size={18} onDark />
                <span style={{ fontSize: 18, fontWeight: 700, color: "#e2e8f0" }}>{tool}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div
        style={{
          background: "rgba(15, 20, 36, 0.88)",
          border: "1.5px solid rgba(255,255,255,0.12)",
          borderRadius: 30,
          padding: "30px 28px",
          boxShadow: "0 24px 60px rgba(0,0,0,0.55)",
          display: "flex",
          flexDirection: "column",
          gap: 24,
        }}
      >
        <div style={{ fontSize: 34, fontWeight: 900, color: "#f8fafc" }}>
          Where Users Leave
        </div>

        {steps.map((s, i) => {
          const fill = spring({
            frame: frame - (8 + i * 10),
            fps,
            config: { damping: 18, stiffness: 120 },
          });
          const isDrop = i === 2;
          return (
            <div key={s.label} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 25, fontWeight: 700, color: "#e2e8f0" }}>{s.label}</span>
                <span
                  style={{
                    fontSize: 20,
                    fontWeight: 800,
                    color: isDrop ? "#fda4af" : "#cbd5e1",
                    background: isDrop ? "rgba(244, 63, 94, 0.18)" : "rgba(255,255,255,0.06)",
                    border: isDrop ? "1px solid rgba(244, 63, 94, 0.45)" : "1px solid rgba(255,255,255,0.08)",
                    padding: "4px 12px",
                    borderRadius: 999,
                  }}
                >
                  {s.tag}
                </span>
              </div>
              <div
                style={{
                  width: "100%",
                  height: 36,
                  borderRadius: 12,
                  background: "rgba(255,255,255,0.06)",
                  overflow: "hidden",
                  padding: 4,
                  boxSizing: "border-box",
                }}
              >
                <div
                  style={{
                    width: `${s.pct * fill}%`,
                    height: "100%",
                    borderRadius: 9,
                    background: `linear-gradient(90deg, ${s.color}, ${isDrop ? "#e11d48" : s.color}cc)`,
                    boxShadow: `0 0 20px ${s.color}55`,
                  }}
                />
              </div>
            </div>
          );
        })}

        <div
          style={{
            marginTop: 4,
            padding: "16px 20px",
            borderRadius: 18,
            background: "rgba(244, 63, 94, 0.14)",
            border: "1.5px solid rgba(244, 63, 94, 0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            scale: String(0.92 + 0.08 * alertPop),
            opacity: alertPop,
            position: "relative",
          }}
        >
          <span style={{ fontSize: 23, fontWeight: 800, color: "#fecdd3" }}>
            Bottleneck detected on Signup
          </span>
          <div style={{ position: "relative", padding: "4px 12px" }}>
            <span style={{ fontSize: 22, fontWeight: 900, color: "#fb7185" }}>FIX FIRST</span>
            {/* demo2.mp4-style hand-drawn marker circle */}
            <svg
              viewBox="0 0 160 54"
              style={{ position: "absolute", inset: -8, width: "calc(100% + 16px)", height: "calc(100% + 16px)", overflow: "visible" }}
            >
              <ellipse
                cx="80"
                cy="27"
                rx="74"
                ry="22"
                fill="none"
                stroke="#fb7185"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray="340"
                strokeDashoffset={340 * (1 - interpolate(frame, [30, 44], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }))}
              />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------- Scene 2: 2x2 Crash Grid (demo.mp4 glowing 2x2 engine tiles) ---------- */
const CrashGridScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const tiles = [
    { num: "01", title: "Crashlytics", sub: "Real-time crashes", icon: "Firebase", accent: "#f59e0b" },
    { num: "02", title: "Sentry", sub: "Stack & breadcrumbs", icon: "Sentry", accent: "#a855f7" },
    { num: "03", title: "ANR Alerts", sub: "Frozen UI detection", icon: "Android", accent: "#22c55e" },
    { num: "04", title: "1-Star Shield", sub: "Fix before reviews", icon: "Googleplay", accent: "#38bdf8" },
  ];

  const meterFill = interpolate(frame, [18, 52], [0.84, 0.994], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  return (
    <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 22, fontFamily: FONT }}>
      <div
        style={{
          fontSize: 20,
          fontWeight: 800,
          letterSpacing: 2.2,
          color: "#94a3b8",
          textAlign: "center",
          textTransform: "uppercase",
        }}
      >
        STABILITY & CRASH ENGINE
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
        {tiles.map((t, i) => {
          const pop = spring({ frame: frame - (4 + i * 7), fps, config: { damping: 14, stiffness: 170 } });
          const active = interpolate(frame, [10 + i * 9, 18 + i * 9], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          return (
            <div
              key={t.num}
              style={{
                background: active > 0.5 ? "rgba(18, 28, 46, 0.94)" : "rgba(14, 18, 30, 0.85)",
                border: `1.5px solid ${active > 0.5 ? t.accent : "rgba(255,255,255,0.12)"}`,
                boxShadow: active > 0.5 ? `0 0 32px ${t.accent}33` : "none",
                borderRadius: 26,
                padding: "24px 20px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                textAlign: "center",
                gap: 12,
                opacity: pop,
                scale: String(0.9 + 0.1 * pop),
              }}
            >
              <div style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 16, fontWeight: 800, color: "#64748b" }}>{t.num}</span>
                <span
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: "50%",
                    background: active > 0.5 ? "#22c55e" : "#1e293b",
                    color: "#052e16",
                    fontSize: 14,
                    fontWeight: 900,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: active > 0.5 ? "0 0 12px #22c55e" : "none",
                  }}
                >
                  {active > 0.5 ? "✓" : ""}
                </span>
              </div>
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: 20,
                  background: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: `0 10px 26px ${t.accent}44`,
                }}
              >
                <SiIcon name={t.icon} size={40} />
              </div>
              <div style={{ fontSize: 28, fontWeight: 900, color: "#f8fafc" }}>{t.title}</div>
              <div style={{ fontSize: 19, fontWeight: 600, color: "#94a3b8" }}>{t.sub}</div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          background: "rgba(15, 22, 36, 0.9)",
          border: "1.5px solid rgba(34, 197, 94, 0.35)",
          borderRadius: 22,
          padding: "18px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <span style={{ fontSize: 23, fontWeight: 800, color: "#cbd5e1" }}>Crash-Free Sessions</span>
        <span style={{ fontSize: 32, fontWeight: 900, color: "#4ade80" }}>
          {(meterFill * 100).toFixed(1)}%
        </span>
      </div>
    </div>
  );
};

/* ---------- Scene 3: Retention Curve (Day 1 · Day 7 · Day 30) ---------- */
const RetentionChartScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const draw = interpolate(frame, [4, 42], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const cardIn = spring({ frame, fps, config: { damping: 15, stiffness: 160 } });

  const pathD = "M 40 70 C 140 72, 190 175, 290 215 C 390 255, 510 270, 740 282";
  const pathLen = 840;

  const milestones = [
    { x: 235, y: 195, label: "Day 1", val: "42%", delay: 14, color: "#38bdf8" },
    { x: 470, y: 262, label: "Day 7", val: "24%", delay: 24, color: "#a855f7" },
    { x: 740, y: 282, label: "Day 30", val: "15%", delay: 34, color: "#22c55e" },
  ];

  return (
    <div
      style={{
        width: "100%",
        display: "flex",
        flexDirection: "column",
        gap: 20,
        fontFamily: FONT,
        opacity: cardIn,
        translate: `0px ${(1 - cardIn) * 28}px`,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: 20, fontWeight: 800, letterSpacing: 2, color: "#94a3b8" }}>
          COHORT RETENTION
        </span>
        <div style={{ display: "flex", gap: 10 }}>
          {["Mixpanel", "Posthog"].map((name) => (
            <div
              key={name}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 7,
                padding: "6px 14px",
                borderRadius: 999,
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.14)",
              }}
            >
              <SiIcon name={name} size={18} onDark />
              <span style={{ fontSize: 17, fontWeight: 700, color: "#e2e8f0" }}>{name}</span>
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          background: "rgba(14, 18, 34, 0.9)",
          border: "1.5px solid rgba(255,255,255,0.14)",
          borderRadius: 30,
          padding: "28px 26px",
          boxShadow: "0 24px 60px rgba(0,0,0,0.55)",
        }}
      >
        <div style={{ fontSize: 34, fontWeight: 900, color: "#f8fafc", marginBottom: 8 }}>
          Users Coming Back
        </div>
        <div style={{ fontSize: 22, fontWeight: 600, color: "#94a3b8", marginBottom: 14 }}>
          Flatten the curve after Day 1
        </div>

        <svg viewBox="0 0 800 340" width="100%" style={{ overflow: "visible" }}>
          <defs>
            <linearGradient id="retLine" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="55%" stopColor="#a855f7" />
              <stop offset="100%" stopColor="#22c55e" />
            </linearGradient>
          </defs>
          {[90, 170, 250, 320].map((y) => (
            <line key={y} x1="20" y1={y} x2="780" y2={y} stroke="rgba(255,255,255,0.08)" strokeDasharray="6 8" />
          ))}
          <path
            d={pathD}
            fill="none"
            stroke="url(#retLine)"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={pathLen}
            strokeDashoffset={pathLen * (1 - draw)}
          />
          {milestones.map((m) => {
            const pop = spring({ frame: frame - m.delay, fps, config: { damping: 12, stiffness: 200 } });
            return (
              <g key={m.label} opacity={pop} transform={`translate(${m.x}, ${m.y}) scale(${pop})`}>
                <circle r="15" fill={m.color} stroke="#0b0f1c" strokeWidth="5" />
                <rect x="-56" y="-76" width="112" height="52" rx="14" fill="#131a2e" stroke={m.color} strokeWidth="2" />
                <text x="0" y="-53" textAnchor="middle" fill="#cbd5e1" fontSize="16" fontWeight="700" fontFamily={FONT}>
                  {m.label}
                </text>
                <text x="0" y="-33" textAnchor="middle" fill="#ffffff" fontSize="21" fontWeight="900" fontFamily={FONT}>
                  {m.val}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

/* ---------- Scene 4: Phone Preview · FitGenie Streak & Smart Push ---------- */
const FitGenieStreakScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const phoneIn = spring({ frame, fps, config: { damping: 14, stiffness: 150 } });
  const pushIn = spring({ frame: frame - 18, fps, config: { damping: 13, stiffness: 180 } });

  const days = ["M", "T", "W", "T", "F", "S", "S"];

  return (
    <div
      style={{
        width: "100%",
        display: "flex",
        justifyContent: "center",
        fontFamily: FONT,
        opacity: phoneIn,
        scale: String(0.92 + 0.08 * phoneIn),
      }}
    >
      <div
        style={{
          width: 470,
          borderRadius: 48,
          background: "linear-gradient(180deg, #14192d 0%, #090c17 100%)",
          border: "3px solid rgba(255,255,255,0.2)",
          boxShadow: "0 30px 70px rgba(0,0,0,0.7), 0 0 50px rgba(56,189,248,0.18)",
          padding: "24px 22px 28px",
          display: "flex",
          flexDirection: "column",
          gap: 18,
          position: "relative",
        }}
      >
        <div
          style={{
            width: 110,
            height: 18,
            borderRadius: 999,
            background: "#02040a",
            alignSelf: "center",
          }}
        />

        {/* Smart Push Notification sliding from top */}
        <div
          style={{
            background: "rgba(30, 41, 59, 0.95)",
            border: "1.5px solid rgba(56, 189, 248, 0.5)",
            borderRadius: 22,
            padding: "14px 16px",
            display: "flex",
            alignItems: "center",
            gap: 14,
            opacity: pushIn,
            translate: `0px ${(1 - pushIn) * -36}px`,
            boxShadow: "0 12px 28px rgba(0,0,0,0.45)",
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: "linear-gradient(135deg, #FFC83D, #f97316)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 22,
              fontWeight: 900,
              color: "#111",
              flexShrink: 0,
            }}
          >
            FG
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#38bdf8" }}>FitGenie · Smart Reminder</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: "#f8fafc", marginTop: 2 }}>
              Log dinner to keep your 7-day streak!
            </div>
          </div>
        </div>

        {/* Streak card inside phone */}
        <div
          style={{
            background: "rgba(255,255,255,0.05)",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 24,
            padding: "22px 20px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 14,
          }}
        >
          <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: 1.5, color: "#fbbf24" }}>
            DAILY MEAL STREAK
          </div>
          <div style={{ fontSize: 56, fontWeight: 900, color: "#ffffff", lineHeight: 1 }}>
            7 DAYS
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            {days.map((d, i) => {
              const p = spring({ frame: frame - (8 + i * 4), fps, config: { damping: 12, stiffness: 200 } });
              return (
                <div
                  key={i}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: "50%",
                    background: i < 6 ? "#22c55e" : "#FFC83D",
                    color: "#090c17",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 19,
                    fontWeight: 900,
                    scale: String(p),
                  }}
                >
                  {d}
                </div>
              );
            })}
          </div>
        </div>

        {/* demo.mp4-style waveform bars at phone bottom */}
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 5, height: 34 }}>
          {Array.from({ length: 18 }).map((_, i) => {
            const h = 8 + Math.abs(Math.sin(frame * 0.25 + i * 0.7)) * 24;
            return (
              <div
                key={i}
                style={{
                  width: 6,
                  height: h,
                  borderRadius: 999,
                  background: i % 3 === 0 ? "#38bdf8" : "#FFC83D",
                  opacity: 0.85,
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ---------- Scene 5: Connected Growth Loop (demo.mp4 Master Sheet style) ---------- */
const GrowthLoopScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const nodes = [
    { title: "01 · Measure", sub: "Track taps & retention", color: "#38bdf8", icon: "Firebase" },
    { title: "02 · Fix Leaks", sub: "Solve drop-offs & bugs", color: "#f43f5e", icon: "Sentry" },
    { title: "03 · Grow", sub: "Higher rating & installs", color: "#22c55e", icon: "Googleplay" },
  ];

  return (
    <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 18, fontFamily: FONT }}>
      <div
        style={{
          fontSize: 20,
          fontWeight: 800,
          letterSpacing: 2.2,
          color: "#94a3b8",
          textAlign: "center",
        }}
      >
        THE APP GROWTH LOOP
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {nodes.map((n, i) => {
          const p = spring({ frame: frame - (4 + i * 9), fps, config: { damping: 14, stiffness: 170 } });
          return (
            <React.Fragment key={n.title}>
              <div
                style={{
                  background: "rgba(15, 21, 36, 0.92)",
                  border: `1.5px solid ${n.color}88`,
                  borderLeft: `8px solid ${n.color}`,
                  borderRadius: 24,
                  padding: "20px 24px",
                  display: "flex",
                  alignItems: "center",
                  gap: 18,
                  boxShadow: `0 12px 34px ${n.color}22`,
                  opacity: p,
                  translate: `${(1 - p) * -36}px 0px`,
                }}
              >
                <div
                  style={{
                    width: 58,
                    height: 58,
                    borderRadius: 16,
                    background: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <SiIcon name={n.icon} size={34} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 30, fontWeight: 900, color: "#f8fafc" }}>{n.title}</div>
                  <div style={{ fontSize: 21, fontWeight: 600, color: "#cbd5e1", marginTop: 2 }}>{n.sub}</div>
                </div>
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: "50%",
                    background: "#22c55e",
                    color: "#052e16",
                    fontSize: 20,
                    fontWeight: 900,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  ✓
                </div>
              </div>
              {i < nodes.length - 1 && (
                <div style={{ alignSelf: "center", width: 4, height: 18, borderRadius: 999, background: "#475569" }} />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

/* ---------- Main B-Roll Scene Wrapper ---------- */
export const BrollScene: React.FC<{ line: Line; children?: React.ReactNode }> = ({
  line,
  children,
}) => {
  const scene = line.scene;
  const accentMap: Record<string, { primary: string; secondary: string }> = {
    "analytics-funnel": { primary: "#f43f5e", secondary: "#38bdf8" },
    "crash-grid": { primary: "#22c55e", secondary: "#a855f7" },
    "retention-chart": { primary: "#a855f7", secondary: "#38bdf8" },
    "fitgenie-streak": { primary: "#38bdf8", secondary: "#f59e0b" },
    "growth-loop": { primary: "#22c55e", secondary: "#38bdf8" },
  };
  const colors = accentMap[scene ?? ""] ?? { primary: "#6d4cff", secondary: "#38bdf8" };

  return (
    <AbsoluteFill>
      <DarkGridBackdrop accent={colors.primary} secondary={colors.secondary} />
      <div
        style={{
          position: "absolute",
          left: 48,
          right: 130,
          top: 455,
          bottom: 455,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
        }}
      >
        {scene === "analytics-funnel" && <AnalyticsFunnelScene />}
        {scene === "crash-grid" && <CrashGridScene />}
        {scene === "retention-chart" && <RetentionChartScene />}
        {scene === "fitgenie-streak" && <FitGenieStreakScene />}
        {scene === "growth-loop" && <GrowthLoopScene />}
      </div>
      {children}
    </AbsoluteFill>
  );
};
