/**
 * Сцены ролика — по сценарию video/scenario.md. Номер сцены = номер строки сценария и файла голоса.
 * Смены картинки привязаны к опорным словам в записи голоса (beat), поэтому совпадают со словами.
 * Звук: всё, что появляется или нажимается, звучит (Pop, Cutout, Tap — сами; остальное — Sfx здесь).
 */
import type { ReactNode } from "react";
import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import {
  Bg,
  C,
  Cutout,
  Phone,
  Pop,
  Route,
  Sfx,
  SfxRun,
  StepTitle,
  Tap,
  Voice,
  beat,
  boxes,
  clamp,
  sceneFrames,
  text,
  useIn,
} from "./kit";

/* 1. Вопросы: сертификат и три вопроса в такт голосу. */
export function S1Questions() {
  const frame = useCurrentFrame();
  const card = useIn(0, { damping: 14, stiffness: 120 });
  const qs = ["Что купить?", "Хватит ли?", "Что сказать на кассе?"];
  const at = [beat(1, 1), beat(1, 2), beat(1, 3)];
  const amount = Math.round(interpolate(frame, [4, 26], [0, 2000], clamp));
  return (
    <Bg color={C.blue}>
      <Voice n={1} />
      <Sfx at={0} src="air" volume={0.3} />
      <SfxRun from={6} to={24} every={2} src="tick" volume={0.14} />
      <Sfx at={26} src="coins" volume={0.22} />
      <div
        style={{
          position: "absolute",
          left: 150,
          top: 300,
          width: 700,
          height: 420,
          borderRadius: 44,
          background: C.yellow,
          boxShadow: "0 40px 80px rgb(0 0 40 / 0.35)",
          translate: `0 ${(1 - card) * 700}px`,
          rotate: `${-6 + (1 - card) * -10}deg`,
          padding: "56px 64px",
          boxSizing: "border-box",
        }}
      >
        <div style={text(44, 700)}>Сертификат</div>
        <div
          style={{
            ...text(164, 800),
            marginTop: 40,
            fontVariantNumeric: "tabular-nums",
            whiteSpace: "nowrap",
          }}
        >
          {amount.toLocaleString("ru-RU")} ₽
        </div>
        <div style={{ ...text(34, 600), marginTop: 30, opacity: 0.7 }}>
          на продукты
        </div>
      </div>
      {qs.map((q, i) => (
        <Pop
          key={q}
          at={at[i]!}
          style={{
            position: "absolute",
            left: 1000,
            top: 250 + i * 200,
            width: 820,
            ...text(i === 2 ? 92 : 112, 800, C.white),
            opacity: frame >= (at[i + 1] ?? 1e9) ? 0.45 : 1,
          }}
        >
          {q}
        </Pop>
      ))}
      <Cutout
        src="grechka"
        size={210}
        x={1760}
        y={140}
        at={at[0]!}
        rotate={12}
      />
      <Cutout
        src="moloko"
        size={200}
        x={150}
        y={150}
        at={at[0]! + 4}
        rotate={-10}
      />
      <Cutout
        src="tushenka"
        size={170}
        x={930}
        y={930}
        at={at[1]! + 2}
        rotate={8}
      />
      <Cutout
        src="luk"
        size={170}
        x={1800}
        y={960}
        at={at[2]! + 2}
        rotate={-8}
      />
    </Bg>
  );
}

/* 2. Для кого: первый раз в магазин самому. */
export function S2Who() {
  const frame = useCurrentFrame();
  const a = useIn(4);
  const b = useIn(10);
  const c = useIn(24);
  const path = interpolate(frame, [6, 70], [0, 1], clamp);
  return (
    <Bg color={C.yellow}>
      <Voice n={2} />
      {/* Шаги по пунктиру от дома до магазина. */}
      <SfxRun
        from={10}
        to={58}
        every={12}
        src={["step1", "step2", "step3", "step4"]}
        volume={0.55}
      />
      <Sfx at={60} src="pop" volume={0.3} />
      <div style={{ position: "absolute", left: 150, top: 220, width: 1600 }}>
        <div style={{ overflow: "hidden", paddingBottom: 10 }}>
          <div style={{ ...text(150, 800), translate: `0 ${(1 - a) * 180}px` }}>
            Первый раз —
          </div>
        </div>
        <div style={{ overflow: "hidden", paddingBottom: 10 }}>
          <div
            style={{
              ...text(150, 800, C.blue),
              translate: `0 ${(1 - b) * 180}px`,
            }}
          >
            в магазин самому
          </div>
        </div>
        <div
          style={{
            ...text(52, 600),
            marginTop: 48,
            opacity: c,
            translate: `0 ${(1 - c) * 30}px`,
            lineHeight: 1.25,
          }}
        >
          После психоневрологического интерната.
          <br />
          Подопечные фонда «Выручаем».
        </div>
      </div>
      {/* Путь от дома до магазина. */}
      <svg
        width={1920}
        height={1080}
        style={{ position: "absolute", inset: 0 }}
      >
        <path
          d="M150 880 C 600 980, 900 800, 1300 900 S 1650 900, 1740 820"
          fill="none"
          stroke={C.ink}
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray="2 28"
          pathLength={1}
          style={{ strokeDasharray: `${path} 1` }}
        />
      </svg>
      <Img
        src={staticFile("img/logo.svg")}
        style={{
          position: "absolute",
          left: 1690,
          top: 720,
          width: 130,
          scale: String(useIn(60, { damping: 11 })),
        }}
      />
    </Bg>
  );
}

/* 3. Название и маршрут. */
export function S3Title() {
  const logo = useIn(0, { damping: 11, stiffness: 160 });
  const name = useIn(5);
  return (
    <Bg color={C.white}>
      <Voice n={3} />
      <Sfx at={0} src="chime" volume={0.3} />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 250,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          gap: 40,
        }}
      >
        <Img
          src={staticFile("img/logo.svg")}
          style={{ width: 170, scale: String(logo) }}
        />
        <div style={{ overflow: "hidden", paddingBottom: 14 }}>
          <div
            style={{ ...text(150, 800), translate: `0 ${(1 - name) * 180}px` }}
          >
            Ясная покупка
          </div>
        </div>
      </div>
      <BigRoute at={beat(3, 1)} />
    </Bg>
  );
}

function BigRoute({ at }: { at: number }) {
  const frame = useCurrentFrame();
  const names = ["Блюдо", "Список", "Магазин", "Касса"];
  const step = 440;
  const left = 300;
  const line = interpolate(frame, [at, at + 36], [0, 1], clamp);
  return (
    <div style={{ position: "absolute", left, top: 620 }}>
      <div
        style={{
          position: "absolute",
          left: 30,
          top: 26,
          height: 12,
          width: step * 3 * line,
          borderRadius: 6,
          background: C.blue,
        }}
      />
      {names.map((n, i) => {
        const on = at + i * 12;
        return (
          <div key={n}>
            <Station name={n} x={i * step} on={on} end={i === 3} />
            <Sfx at={on} src={`note${i + 1}`} volume={0.34} />
          </div>
        );
      })}
    </div>
  );
}

function Station({
  name,
  x,
  on,
  end,
}: {
  name: string;
  x: number;
  on: number;
  end: boolean;
}) {
  const p = useIn(on, { damping: 10, stiffness: 200 });
  const frame = useCurrentFrame();
  const lit = frame >= on;
  const size = end ? 76 : 64;
  return (
    <div
      style={{
        position: "absolute",
        left: x + 32,
        top: 0,
        width: 400,
        marginLeft: -200,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
      }}
    >
      <div
        style={{
          width: size,
          height: size,
          marginTop: end ? -6 : 0,
          boxSizing: "border-box",
          borderRadius: "50%",
          border: `12px solid ${C.blue}`,
          background: lit ? (end ? C.yellow : C.blue) : C.white,
          scale: String(0.6 + 0.4 * p),
        }}
      />
      <div
        style={{
          ...text(48, 800, end && lit ? C.ink : C.blue),
          marginTop: end ? 16 : 22,
          whiteSpace: "nowrap",
          padding: end ? "4px 16px" : 0,
          borderRadius: 14,
          background: end && lit ? C.yellow : "transparent",
          opacity: lit ? 1 : 0.35,
        }}
      >
        {name}
      </div>
    </div>
  );
}

/* 4. Блюдо: главная → «Блюда» → гречка с тушёнкой. */
export function S4Dish() {
  const tab = 14;
  const pick = beat(4, 1) + 4;
  const add = pick + 34;
  return (
    <Bg color={C.paper}>
      <Voice n={4} />
      <StepTitle
        n={1}
        title="Блюдо"
        sub="Выбираете по картинке"
        color={C.ink}
      />
      <Route current={0} color={C.blue} />
      <Phone
        shots={[
          { src: "home", at: 0 },
          { src: "catalog", at: tab + 6 },
          { src: "dish", at: pick + 6 },
        ]}
      >
        <Tap box={boxes["home.dishesTab"]!} at={tab} />
        <Tap box={boxes["catalog.grechka"]!} at={pick} dy={0.3} />
        <Tap box={boxes["dish.add"]!} at={add} />
      </Phone>
    </Bg>
  );
}

/* 5. Список: деньги считаются, остаток. */
export function S5Plan() {
  const frame = useCurrentFrame();
  const money = boxes["plan.money"]!;
  const count = 54;
  const left = Math.round(
    interpolate(frame, [count, count + 28], [0, 1257], clamp),
  );
  const ok = useIn(count + 26, { damping: 10, stiffness: 220 });
  return (
    <Bg color={C.yellow}>
      <Voice n={5} />
      <SfxRun from={count} to={count + 26} every={2} src="tick" volume={0.14} />
      <Sfx at={count + 26} src="coins" volume={0.28} />
      <StepTitle n={2} title="Список" sub="Сумма видна сразу" color={C.ink} />
      <Route current={1} color={C.ink} />
      <Phone
        shots={[{ src: "plan", at: 0 }]}
        zoom={{
          at: 26,
          to: sceneFrames(5) - 20,
          scale: 1.45,
          focus: { x: money.x + money.w / 2, y: money.y + money.h / 2 },
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 140,
          top: 640,
          display: "flex",
          alignItems: "baseline",
          gap: 24,
          opacity: frame >= count ? 1 : 0,
        }}
      >
        <span style={text(56, 700)}>Останется</span>
        <span
          style={{
            ...text(120, 800, C.blue),
            fontVariantNumeric: "tabular-nums",
            scale: String(0.9 + 0.1 * ok),
          }}
        >
          {left.toLocaleString("ru-RU")} ₽
        </span>
      </div>
    </Bg>
  );
}

/* 6. Магазин: один товар на экране, «Взял», замена. */
export function S6Shop() {
  const took1 = beat(6, 3) + 8;
  const took2 = took1 + 18;
  const notFound = beat(6, 4) + 2;
  return (
    <Bg color={C.blue}>
      <Voice n={6} />
      <StepTitle
        n={3}
        title="Магазин"
        sub="Один товар на экране"
        color={C.white}
      />
      <Route current={2} color={C.white} />
      <Phone
        shots={[
          { src: "shop-1", at: 0 },
          { src: "shop-2", at: took1 + 4 },
          { src: "shop-3", at: took2 + 4 },
          { src: "shop-replace", at: notFound + 8 },
        ]}
      >
        <Tap box={boxes["shop.took"]!} at={took1} />
        <Tap box={boxes["shop.took"]!} at={took2} />
        <Sfx at={took1 + 3} src="check" volume={0.2} />
        <Sfx at={took2 + 3} src="check" volume={0.2} />
        <Tap box={{ ...boxes["shop.took"]!, x: 18 }} at={notFound} dx={0.4} />
      </Phone>
      <Chip at={notFound + 14} x={140} y={760}>
        Не нашли — есть замена
      </Chip>
    </Bg>
  );
}

function Chip({
  at,
  x,
  y,
  children,
  color = C.yellow,
}: {
  at: number;
  x: number;
  y: number;
  children: ReactNode;
  color?: string;
}) {
  return (
    <Pop
      at={at}
      style={{
        position: "absolute",
        left: x,
        top: y,
        padding: "16px 30px",
        borderRadius: 22,
        background: color,
        ...text(44, 800),
      }}
    >
      {children}
    </Pop>
  );
}

/* 7. Касса: шаги и карточка для кассира на весь экран. */
export function S7Checkout() {
  const frame = useCurrentFrame();
  const show = beat(7, 1) - 4; // нажатие — на слове «карточка»
  const card = useIn(show + 8, { damping: 16, stiffness: 120 });
  return (
    <Bg color={C.ink}>
      <Voice n={7} />
      <Sfx at={12} src="beep" volume={0.1} />
      <Sfx at={show + 6} src="paper" volume={0.6} />
      <StepTitle n={4} title="Касса" sub="Подсказки по шагам" color={C.white} />
      <Route current={3} color={C.white} />
      <Phone shots={[{ src: "checkout", at: 0 }]}>
        <Tap box={boxes["checkout.show"]!} at={show} />
      </Phone>
      {frame >= show + 8 ? (
        <div
          style={{
            position: "absolute",
            left: 960 - 880 * card,
            top: 540 - 480 * card,
            width: 1760 * card,
            height: 960 * card,
            borderRadius: 48,
            background: C.yellow,
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "0 160px",
            boxSizing: "border-box",
            boxShadow: "0 40px 100px rgb(0 0 0 / 0.5)",
          }}
        >
          <div style={{ opacity: interpolate(card, [0.7, 1], [0, 1], clamp) }}>
            <div style={{ ...text(40, 700), opacity: 0.7, marginBottom: 30 }}>
              Карточка для кассира
            </div>
            <div style={{ ...text(100, 800), lineHeight: 1.1 }}>
              Я оплачиваю продуктовым сертификатом фонда «Выручаем». Пожалуйста,
              помогите мне.
            </div>
          </div>
        </div>
      ) : null}
    </Bg>
  );
}

/* 8. Для всех: послушать, крупный шрифт, тёмная тема. */
export function S8Access() {
  const frame = useCurrentFrame();
  const labels = [
    { at: beat(8, 0), t: "Послушать" },
    { at: beat(8, 1), t: "Крупный шрифт" },
    { at: beat(8, 2), t: "Тёмная тема" },
  ];
  const wave = (i: number) =>
    0.45 + 0.55 * Math.abs(Math.sin(frame / 4 + i * 1.3));
  return (
    <Bg color={C.paper}>
      <Voice n={8} />
      <Sfx at={labels[1]!.at - 10} src="whoosh3" volume={0.12} />
      <Sfx at={labels[2]!.at - 10} src="whoosh3" volume={0.12} />
      <Phone
        shots={[{ src: "shop-1", at: 0 }]}
        x={430}
        y={600}
        from="bottom"
        enter={0}
      />
      <Phone
        shots={[{ src: "shop-xlarge", at: 0 }]}
        x={960}
        y={600}
        from="bottom"
        enter={labels[1]!.at - 8}
      />
      <Phone
        shots={[{ src: "tg-shop", at: 0 }]}
        x={1490}
        y={600}
        from="bottom"
        enter={labels[2]!.at - 8}
        dark
      />
      {labels.map((l, i) => (
        <Pop
          key={l.t}
          at={l.at}
          style={{
            position: "absolute",
            left: [430, 960, 1490][i]! - 230,
            top: 40,
            width: 460,
            display: "flex",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              padding: "14px 30px",
              borderRadius: 999,
              background: i === 2 ? C.ink : C.blue,
              ...text(44, 800, C.white),
            }}
          >
            {i === 0 ? (
              <span
                style={{
                  display: "flex",
                  gap: 6,
                  alignItems: "center",
                  height: 40,
                }}
              >
                {[0, 1, 2, 3].map((k) => (
                  <span
                    key={k}
                    style={{
                      width: 7,
                      height: 40 * wave(k),
                      borderRadius: 4,
                      background: C.yellow,
                    }}
                  />
                ))}
              </span>
            ) : null}
            {l.t}
          </div>
        </Pop>
      ))}
    </Bg>
  );
}

/* 9. Куратор и дневник. */
export function S9Curator() {
  const frame = useCurrentFrame();
  const diary = beat(9, 1);
  const share = boxes["curator.share"]!;
  const scroll = interpolate(frame, [16, 46], [0, share.y - 120], clamp);
  const weeks = [
    { w: "Неделя 1", v: 0 },
    { w: "Неделя 2", v: 0 },
    { w: "Неделя 3", v: 25 },
    { w: "Неделя 4", v: 75 },
  ];
  const showDiary = useIn(diary, { damping: 20, stiffness: 140 });
  return (
    <Bg color={C.white}>
      <Voice n={9} />
      <Sfx at={diary - 2} src="whoosh2" volume={0.16} />
      {weeks.map((w, i) => (
        <Sfx
          key={w.w}
          at={diary + 10 + i * 6}
          src={`note${i + 1}`}
          volume={0.18}
        />
      ))}
      <Phone
        shots={[{ src: "curator-full", at: 0, scroll }]}
        x={interpolate(showDiary, [0, 1], [1300, 520])}
      />
      <div
        style={{
          position: "absolute",
          left: interpolate(showDiary, [0, 1], [140, -900]),
          top: 260,
          width: 760,
        }}
      >
        <div style={text(44, 700, "#5B3FC4")}>Для куратора</div>
        <div style={{ ...text(120, 800), marginTop: 16 }}>Список — ссылкой</div>
        <div style={{ ...text(48, 600), marginTop: 30, lineHeight: 1.25 }}>
          Или QR-кодом и на бумаге. Без имён и личных данных.
        </div>
      </div>
      {frame >= diary ? (
        <div
          style={{
            position: "absolute",
            left: 940,
            top: 170,
            width: 860,
            translate: `${(1 - showDiary) * 900}px 0`,
          }}
        >
          <div style={text(44, 700, "#5B3FC4")}>Дневник самостоятельности</div>
          <div style={{ ...text(84, 800), marginTop: 12, marginBottom: 46 }}>
            Сам — всё чаще
          </div>
          {weeks.map((w, i) => {
            const grow = interpolate(
              frame,
              [diary + 10 + i * 6, diary + 34 + i * 6],
              [0, w.v],
              clamp,
            );
            return (
              <div key={w.w} style={{ marginBottom: 34 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    ...text(40, 700),
                    marginBottom: 12,
                  }}
                >
                  <span>{w.w}</span>
                  <span
                    style={{
                      color: "#5B3FC4",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {Math.round(grow)} %
                  </span>
                </div>
                <div
                  style={{
                    height: 26,
                    borderRadius: 13,
                    background: "#E4E7F0",
                  }}
                >
                  <div
                    style={{
                      height: 26,
                      width: `${Math.max(grow, 0)}%`,
                      borderRadius: 13,
                      background: "#5B3FC4",
                    }}
                  />
                </div>
              </div>
            );
          })}
          <div style={{ ...text(32, 600), opacity: 0.65 }}>
            доля шагов, которые человек сделал сам
          </div>
        </div>
      ) : null}
    </Bg>
  );
}

/* 10. Где работает. */
export function S10Where() {
  const chips = [
    { t: "В браузере и в Telegram", at: beat(10, 0) + 4 },
    { t: "Без регистрации", at: beat(10, 1) },
    { t: "Даже без интернета", at: beat(10, 2) },
  ];
  return (
    <Bg color="#17212B">
      <Voice n={10} />
      <Phone shots={[{ src: "tg-home", at: 0 }]} x={1380} from="bottom" dark />
      <div style={{ position: "absolute", left: 140, top: 250 }}>
        {chips.map((c, i) => (
          <Pop key={c.t} at={c.at} style={{ marginBottom: 40 }}>
            <div
              style={{
                display: "inline-block",
                padding: "22px 40px",
                borderRadius: 28,
                background: i === 0 ? C.blue : i === 1 ? C.yellow : C.white,
                ...text(64, 800, i === 0 ? C.white : C.ink),
              }}
            >
              {c.t}
            </div>
          </Pop>
        ))}
      </div>
    </Bg>
  );
}

/* 11. Финал. */
export function S11End() {
  const logo = useIn(0, { damping: 11 });
  const name = useIn(4);
  const sub = useIn(beat(11, 1));
  const links = useIn(beat(11, 1) + 14);
  return (
    <Bg color={C.blue}>
      <Voice n={11} />
      <Sfx at={0} src="chime" volume={0.24} />
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          <Img
            src={staticFile("img/logo.svg")}
            style={{
              width: 160,
              scale: String(logo),
              borderRadius: 40,
              boxShadow: "0 0 0 6px rgb(255 255 255 / 0.35)",
            }}
          />
          <div style={{ overflow: "hidden", paddingBottom: 14 }}>
            <div
              style={{
                ...text(150, 800, C.white),
                translate: `0 ${(1 - name) * 180}px`,
              }}
            >
              Ясная покупка
            </div>
          </div>
        </div>
        <div
          style={{
            ...text(64, 700, C.yellow),
            marginTop: 40,
            opacity: sub,
            translate: `0 ${(1 - sub) * 30}px`,
          }}
        >
          Сам куплю продукты по сертификату
        </div>
        {/* Только бот: белая плашка, знак Telegram в его фирменном цвете и адрес. */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 22,
            marginTop: 90,
            padding: "18px 40px 18px 22px",
            borderRadius: 999,
            background: C.white,
            boxShadow: "0 24px 48px rgb(0 0 40 / 0.25)",
            opacity: links,
            translate: `0 ${(1 - links) * 30}px`,
          }}
        >
          <TelegramMark size={64} />
          <span style={text(52, 800)}>@yasnaya_pokupka_bot</span>
        </div>
      </div>
    </Bg>
  );
}

/** Знак Telegram (Simple Icons, CC0): круг фирменного цвета, самолётик — «вырезан» и берёт цвет плашки. */
function TelegramMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path
        fill="#2AABEE"
        d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"
      />
    </svg>
  );
}
