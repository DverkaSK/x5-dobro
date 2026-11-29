/**
 * Ролик целиком: 11 сцен подряд, между ними — быстрые сдвиги и шторки с «вжух».
 * Длина каждой сцены — по длине фразы голоса (src/timing.json).
 */
import { Audio } from "@remotion/media";
import {
  TransitionSeries,
  springTiming,
  type TransitionPresentation,
} from "@remotion/transitions";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { staticFile } from "remotion";
import { Sfx, TRANSITION, sceneFrames } from "./kit";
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
      {whooshes.map((at) => (
        <Sfx key={at} at={at - 2} src="whoosh" volume={0.25} />
      ))}
      {music ? (
        <Audio src={staticFile("music.mp3")} volume={0.12} loop />
      ) : null}
    </>
  );
}
