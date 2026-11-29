/**
 * Ролик целиком: 11 сцен подряд, между ними — быстрые сдвиги и шторки с «вжух».
 * Длина каждой сцены — по длине фразы голоса (src/timing.json).
 * Музыка (public/music.wav, scripts/music.py) приглушается, пока звучит голос, и поднимается в паузах и в финале.
 */
import { Audio } from "@remotion/media";
import {
  TransitionSeries,
  springTiming,
  type TransitionPresentation,
} from "@remotion/transitions";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { interpolate, staticFile } from "remotion";
import {
  FPS,
  Sfx,
  TRANSITION,
  VOICE_DELAY,
  sceneFrames,
  sceneStart,
  scenes,
} from "./kit";
import {
  S10Where,
  S11End,
  S1Questions,
  S2Who,
  S3Title,
  S4Dish,
  S5Plan,
  S6Shop,
  S7Checkout,
  S8Access,
  S9Curator,
} from "./scenes";

export type VideoProps = { music: boolean };

const SCENES = [
  S1Questions,
  S2Who,
  S3Title,
  S4Dish,
  S5Plan,
  S6Shop,
  S7Checkout,
  S8Access,
  S9Curator,
  S10Where,
  S11End,
];

const NAMES = [
  "Вопросы",
  "Для кого",
  "Название",
  "Блюдо",
  "Список",
  "Магазин",
  "Касса",
  "Для всех",
  "Куратор",
  "Где работает",
  "Финал",
];

/** Переходы: магазинные шаги едут слева направо, как по маршруту; остальные — шторкой. */
const presentation = (
  i: number,
): TransitionPresentation<Record<string, unknown>> =>
  i >= 3 && i <= 6
    ? (slide({ direction: "from-right" }) as TransitionPresentation<
        Record<string, unknown>
      >)
    : i % 2
      ? (wipe({ direction: "from-left" }) as TransitionPresentation<
          Record<string, unknown>
        >)
      : (slide({ direction: "from-bottom" }) as TransitionPresentation<
          Record<string, unknown>
        >);

const timing = springTiming({
  config: { damping: 200 },
  durationInFrames: TRANSITION,
});

export const totalFrames = () =>
  SCENES.reduce((sum, _, i) => sum + sceneFrames(i + 1), 0) -
  TRANSITION * (SCENES.length - 1);

/** Громкость музыки: под голосом — фон, в паузах чуть выше, до первой и после последней фразы — в полную. */
const MUSIC = { under: 0.13, gap: 0.2, open: 0.42 };
const RAMP = 8;
const voiceSpans = scenes.map((s, i) => {
  const from = sceneStart(i + 1) + VOICE_DELAY;
  return [from, from + Math.ceil(s.seconds * FPS)] as const;
});

function musicVolume(f: number) {
  const first = voiceSpans[0]![0];
  const last = voiceSpans[voiceSpans.length - 1]![1];
  if (f < first) return MUSIC.open;
  if (f > last)
    return interpolate(f, [last, last + RAMP * 2], [MUSIC.under, MUSIC.open], {
      extrapolateRight: "clamp",
    });
  // Ближайшее расстояние до фразы: внутри фразы — 0, в паузе между фразами — сколько кадров до края.
  let dist = Infinity;
  for (const [a, b] of voiceSpans) {
    if (f >= a && f <= b) return MUSIC.under;
    dist = Math.min(dist, Math.abs(f - a), Math.abs(f - b));
  }
  return interpolate(dist, [0, RAMP], [MUSIC.under, MUSIC.gap], {
    extrapolateRight: "clamp",
  });
}

export function Video({ music }: VideoProps) {
  let start = 0;
  const whooshes: number[] = [];
  SCENES.forEach((_, i) => {
    if (i > 0) whooshes.push(start - TRANSITION);
    start += sceneFrames(i + 1) - TRANSITION;
  });
  return (
    <>
      <TransitionSeries name="Сцены">
        {SCENES.flatMap((Scene, i) => [
          ...(i > 0
            ? [
                <TransitionSeries.Transition
                  key={`t${i}`}
                  presentation={presentation(i)}
                  timing={timing}
                />,
              ]
            : []),
          <TransitionSeries.Sequence
            key={`s${i}`}
            name={NAMES[i]}
            durationInFrames={sceneFrames(i + 1)}
          >
            <Scene />
          </TransitionSeries.Sequence>,
        ])}
      </TransitionSeries>
      {whooshes.map((at, i) => (
        <Sfx
          key={at}
          at={at - 2}
          src={`whoosh${(i % 6) + 1}`}
          volume={0.22}
        />
      ))}
      {music ? (
        <Audio
          name="Музыка"
          src={staticFile("music.wav")}
          volume={musicVolume}
        />
      ) : null}
    </>
  );
}
