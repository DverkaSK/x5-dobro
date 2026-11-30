/**
 * Общие детали ролика: цвета и шрифт приложения, телефон с экранами, «нажатие» пальцем, подписи шагов.
 * Все движения — от номера кадра (useCurrentFrame), CSS-анимации Remotion не рендерит.
 */
import { loadFont } from "@remotion/fonts";
import { Audio } from "@remotion/media";
import type { CSSProperties, ReactNode } from "react";
import {
  AbsoluteFill,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import boxesJson from "../public/shots/boxes.json";
import music from "./music.json";
import timing from "./timing.json";

export const C = {
  blue: "#1F4FD6",
  blueDeep: "#163BA8",
  yellow: "#FFD84D",
  ink: "#161A22",
  paper: "#F3F5FA",
  white: "#FFFFFF",
  green: "#1E9E57",
};

export const FONT = "Golos";
/** Golos по частям, как в приложении: кириллица, латиница с цифрами, знак ₽ (latin-ext). */
const SUBSETS = {
  cyrillic: "U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116",
  latin:
    "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
  "latin-ext": "U+0100-02BA,U+20A0-20AB,U+20AD-20C0,U+2113",
};
for (const weight of ["400", "600", "700", "800"])
  for (const [subset, unicodeRange] of Object.entries(SUBSETS))
    loadFont({
      family: FONT,
      url: staticFile(`fonts/golos-text-${subset}-${weight}-normal.woff2`),
      weight,
      unicodeRange,
    });

export const FPS = 30;
/** Голос начинается чуть позже начала сцены, после — пауза: смена сцены не съедает слова. */
export const VOICE_DELAY = 6;
export const TAIL = 18;
export const TRANSITION = 10;

export type Box = { x: number; y: number; w: number; h: number };
export const boxes = boxesJson as Record<string, Box>;

export const scenes = timing.scenes;
const voiced = (n: number) =>
  Math.ceil(scenes[n - 1]!.seconds * FPS) + VOICE_DELAY + TAIL;
/** Финал держится, пока не доиграет концовка музыки (src/music.json — scripts/music.py). */
const END_HOLD = Math.max(
  0,
  Math.ceil(music.seconds * FPS) -
    (scenes.reduce((sum, _, i) => sum + voiced(i + 1), 0) -
      TRANSITION * (scenes.length - 1)),
);
/** Длина сцены в кадрах: голос + паузы (у финала — ещё и концовка музыки). */
export const sceneFrames = (n: number) =>
  voiced(n) + (n === scenes.length ? END_HOLD : 0);

/** Кадр начала сцены n в ролике целиком (сцены перекрываются на время перехода). */
export const sceneStart = (n: number) => {
  let f = 0;
  for (let i = 1; i < n; i++) f += sceneFrames(i) - TRANSITION;
  return f;
};

/** Кадр начала фразы № i в сцене n (по паузам в записи голоса). */
export const beat = (n: number, i: number) =>
  VOICE_DELAY +
  Math.round((scenes[n - 1]!.beats[i] ?? scenes[n - 1]!.seconds) * FPS);

export const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

/** Упругое появление с момента at: 0 → 1. */
export function useIn(
  at: number,
  config: { damping?: number; stiffness?: number; mass?: number } = {},
) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({
    frame: frame - at,
    fps,
    config: { damping: 18, stiffness: 170, ...config },
  });
}

export function Voice({ n }: { n: number }) {
  return (
    <Sequence from={VOICE_DELAY} name={`Голос ${n}`} layout="none">
      <Audio src={staticFile(`voice/${String(n).padStart(2, "0")}.wav`)} />
    </Sequence>
  );
}

/**
 * Звук в кадре at. Звуки — готовые, из библиотек Kenney (CC0) и Mixkit: список и ссылки — public/sfx/SOURCES.md.
 * Громкость задаётся относительно голоса: все файлы выровнены по пику −1 dBFS.
 */
export function Sfx({
  at,
  src,
  volume = 0.3,
}: {
  at: number;
  src: string;
  volume?: number;
}) {
  return (
    <Sequence from={Math.max(0, at)} name={`♪ ${src}`} layout="none">
      <Audio src={staticFile(`sfx/${src}.wav`)} volume={volume} />
    </Sequence>
  );
}

/** Звук, повторённый с шагом every кадров: счётчик денег, шаги. */
export function SfxRun({
  from,
  to,
  every,
  src,
  volume,
}: {
  from: number;
  to: number;
  every: number;
  src: string | string[];
  volume?: number;
}) {
  const list = Array.isArray(src) ? src : [src];
  const at: number[] = [];
  for (let f = from; f <= to; f += every) at.push(f);
  return (
    <>
      {at.map((f, i) => (
        <Sfx key={f} at={f} src={list[i % list.length]!} volume={volume} />
      ))}
    </>
  );
}

export const text = (
  size: number,
  weight = 700,
  color: string = C.ink,
): CSSProperties => ({
  fontFamily: FONT,
  fontSize: size,
  fontWeight: weight,
  color,
  lineHeight: 1.05,
  letterSpacing: size > 80 ? "-0.025em" : "-0.01em",
  margin: 0,
});

export function Bg({
  color,
  children,
}: {
  color: string;
  children?: ReactNode;
}) {
  return (
    <AbsoluteFill style={{ background: color, overflow: "hidden" }}>
      {children}
    </AbsoluteFill>
  );
}

/* ---------- Телефон ---------- */

/** Экран телефона в ролике: 390×844 CSS px приложения, увеличенные в S раз. */
export const S = 1.1;
export const SCREEN_W = 390 * S;
export const SCREEN_H = 844 * S;
const BEZEL = 14;

export type Shot = { src: string; at: number; scroll?: number };

/** Экраны сменяются как в приложении: новый въезжает справа, старый уходит влево. */
function Screens({ shots }: { shots: Shot[] }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = shots.map((s, i) =>
    i === 0
      ? 1
      : spring({
          frame: frame - s.at,
          fps,
          config: { damping: 22, stiffness: 190 },
        }),
  );
  return (
    <>
      {shots.map((s, i) => {
        const next = p[i + 1] ?? 0;
        const x = (1 - p[i]!) * 100 - next * 28;
        if (i > 0 && frame < s.at) return null;
        if (next >= 0.999) return null;
        return (
          <div
            key={s.src + i}
            style={{
              position: "absolute",
              inset: 0,
              translate: `${x}% 0`,
              overflow: "hidden",
              boxShadow: i > 0 ? "-12px 0 30px rgb(0 0 0 / 0.18)" : undefined,
            }}
          >
            <Img
              src={staticFile(`shots/${s.src}.png`)}
              style={{
                width: SCREEN_W,
                display: "block",
                translate: `0 ${-(s.scroll ?? 0) * S}px`,
              }}
            />
          </div>
        );
      })}
    </>
  );
}

/**
 * Телефон. x, y — центр в кадре; zoom — увеличение на точку focus (в CSS px экрана приложения).
 * enter — кадр, когда телефон въезжает.
 */
export function Phone({
  shots,
  x = 1300,
  y = 540,
  enter = 0,
  from = "right",
  zoom,
  tilt = 0,
  dark = false,
  children,
}: {
  shots: Shot[];
  x?: number;
  y?: number;
  enter?: number;
  from?: "right" | "bottom" | "none";
  zoom?: {
    at: number;
    to: number;
    scale: number;
    focus: { x: number; y: number };
  };
  tilt?: number;
  dark?: boolean;
  children?: ReactNode;
}) {
  const frame = useCurrentFrame();
  const inP = useIn(enter, { damping: 20, stiffness: 120 });
  const W = SCREEN_W + BEZEL * 2;
  const H = SCREEN_H + BEZEL * 2;
  const dx = from === "right" ? (1 - inP) * 900 : 0;
  const dy = from === "bottom" ? (1 - inP) * 1100 : 0;

  let scale = 1;
  let tx = 0;
  let ty = 0;
  if (zoom) {
    const z = interpolate(
      frame,
      [zoom.at, zoom.at + 14, zoom.to, zoom.to + 14],
      [0, 1, 1, 0],
      {
        ...clamp,
      },
    );
    const eased = z * z * (3 - 2 * z);
    scale = 1 + (zoom.scale - 1) * eased;
    // Сдвигаем так, чтобы точка focus оказалась в центре кадра телефона.
    tx = -(zoom.focus.x * S - SCREEN_W / 2) * (scale - 1);
    ty = -(zoom.focus.y * S - SCREEN_H / 2) * (scale - 1);
  }

  return (
    <div
      style={{
        position: "absolute",
        left: x - W / 2,
        top: y - H / 2,
        width: W,
        height: H,
        translate: `${dx + tx}px ${dy + ty}px`,
        scale: String(scale),
        rotate: `${tilt * (1 - inP) + 0}deg`,
        borderRadius: 64,
        background: dark ? "#05070a" : "#0E1116",
        boxShadow:
          "0 40px 80px rgb(10 20 50 / 0.35), inset 0 0 0 2px rgb(255 255 255 / 0.08)",
        padding: BEZEL,
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          position: "relative",
          width: SCREEN_W,
          height: SCREEN_H,
          borderRadius: 50,
          overflow: "hidden",
          background: dark ? "#0f1318" : C.paper,
        }}
      >
        <Screens shots={shots} />
        {children}
      </div>
    </div>
  );
}

/** Палец нажимает в точку box (координаты экрана приложения): подлетает, нажимает, круг расходится. */
export function Tap({
  box,
  at,
  dx = 0.5,
  dy = 0.5,
}: {
  box: Box;
  at: number;
  dx?: number;
  dy?: number;
}) {
  const frame = useCurrentFrame();
  const x = (box.x + box.w * dx) * S;
  const y = (box.y + box.h * dy) * S;
  const come = interpolate(frame, [at - 10, at], [0, 1], clamp);
  const press = interpolate(frame, [at, at + 4, at + 9], [1, 0.82, 1], clamp);
  const ring = interpolate(frame, [at, at + 16], [0, 1], clamp);
  const gone = interpolate(frame, [at + 10, at + 18], [1, 0], clamp);
  if (frame < at - 10 || frame > at + 20) return null;
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: x - 60,
          top: y - 60,
          width: 120,
          height: 120,
          borderRadius: "50%",
          border: `6px solid ${C.yellow}`,
          scale: String(0.4 + ring * 0.9),
          opacity: (1 - ring) * (frame >= at ? 1 : 0),
        }}
      />
      <div
        style={{
          position: "absolute",
          left: x - 34,
          top: y - 34,
          width: 68,
          height: 68,
          borderRadius: "50%",
          background: "rgb(255 255 255 / 0.55)",
          border: "4px solid rgb(22 26 34 / 0.55)",
          boxShadow: "0 6px 18px rgb(0 0 0 / 0.25)",
          translate: `${(1 - come) * 60}px ${(1 - come) * 90}px`,
          scale: String(press),
          opacity: come * gone,
        }}
      />
      <Sfx at={at} src="tap" volume={0.45} />
    </>
  );
}

/* ---------- Подписи ---------- */

const STATIONS = ["Блюдо", "Список", "Магазин", "Касса"];

/** Маршрут из четырёх станций: пройденные залиты, текущая крупнее. */
export function Route({
  current,
  color,
  at = 0,
  x = 140,
  y = 900,
}: {
  current: number;
  color: string;
  at?: number;
  x?: number;
  y?: number;
}) {
  const p = useIn(at, { damping: 200 });
  const step = 150;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: step * 3 + 60,
        height: 90,
      }}
    >
      {/* Линия — отрезками между кольцами: сквозь пустые кольца она не просвечивает. */}
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: i * step + 32,
            top: 13,
            height: 6,
            width: (step - 32) * Math.min(1, Math.max(0, p * 3 - i)),
            background: color,
            opacity: 0.9,
          }}
        />
      ))}
      {STATIONS.map((name, i) => {
        const done = i < current;
        const now = i === current;
        const end = i === 3;
        return (
          <div
            key={name}
            style={{
              position: "absolute",
              left: i * step + 16,
              top: 0,
              width: 140,
              marginLeft: -70,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <div
              style={{
                width: 32,
                height: 32,
                boxSizing: "border-box",
                borderRadius: "50%",
                border: `6px solid ${color}`,
                background:
                  done || now ? (end ? C.yellow : color) : "transparent",
                scale: now ? String(1 + 0.25 * p) : "1",
              }}
            />
            <div
              style={{
                ...text(26, now ? 800 : 600, color),
                marginTop: 12,
                whiteSpace: "nowrap",
                opacity: now ? 1 : 0.7,
              }}
            >
              {name}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Крупная подпись слева: номер шага и слово, ниже — короткое пояснение. Строки выезжают снизу из-под маски. */
export function StepTitle({
  n,
  title,
  sub,
  color,
  at = 4,
}: {
  n: number;
  title: string;
  sub?: ReactNode;
  color: string;
  at?: number;
}) {
  const a = useIn(at);
  const b = useIn(at + 5);
  const c = useIn(at + 12);
  return (
    <div style={{ position: "absolute", left: 140, top: 230, width: 760 }}>
      <div style={{ overflow: "hidden", paddingBottom: 8 }}>
        <div
          style={{
            ...text(44, 700, color),
            opacity: 0.75,
            translate: `0 ${(1 - a) * 70}px`,
          }}
        >
          Шаг {n}
        </div>
      </div>
      <div style={{ overflow: "hidden", paddingBottom: 12 }}>
        <div
          style={{
            ...text(168, 800, color),
            translate: `0 ${(1 - b) * 190}px`,
          }}
        >
          {title}
        </div>
      </div>
      {sub ? (
        <div
          style={{
            ...text(52, 600, color),
            lineHeight: 1.2,
            marginTop: 24,
            translate: `0 ${(1 - c) * 40}px`,
            opacity: c,
          }}
        >
          {sub}
        </div>
      ) : null}
    </div>
  );
}

/** Слово или фраза «впрыгивает» в кадр в момент at. */
export function Pop({
  at,
  children,
  style,
  from = 60,
  sound = "pop",
}: {
  at: number;
  children: ReactNode;
  style?: CSSProperties;
  from?: number;
  sound?: string | null;
}) {
  const frame = useCurrentFrame();
  const p = useIn(at, { damping: 13, stiffness: 190 });
  return (
    <>
      {frame >= at ? (
        <div
          style={{
            ...style,
            translate: `0 ${(1 - p) * from}px`,
            scale: String(0.85 + 0.15 * p),
          }}
        >
          {children}
        </div>
      ) : null}
      {sound ? <Sfx at={at} src={sound} volume={0.32} /> : null}
    </>
  );
}

export function Cutout({
  src,
  size,
  x,
  y,
  at,
  rotate = 0,
  drift = 1,
}: {
  src: string;
  size: number;
  x: number;
  y: number;
  at: number;
  rotate?: number;
  drift?: number;
}) {
  const frame = useCurrentFrame();
  const p = useIn(at, { damping: 12, stiffness: 150 });
  const sound = <Sfx at={at} src="pop2" volume={0.16} />;
  if (frame < at) return sound;
  const float = Math.sin((frame - at) / 18) * 8 * drift;
  return (
    <>
      {sound}
      <Img
        src={staticFile(`img/${src}.webp`)}
        style={{
          position: "absolute",
          left: x - size / 2,
          top: y - size / 2,
          width: size,
          height: size,
          objectFit: "contain",
          scale: String(p),
          rotate: `${rotate * p + Math.sin((frame - at) / 30) * 3}deg`,
          translate: `0 ${float}px`,
          filter: "drop-shadow(0 18px 24px rgb(0 0 0 / 0.25))",
        }}
      />
    </>
  );
}
