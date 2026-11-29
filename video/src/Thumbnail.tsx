/**
 * Превью ролика для YouTube: 1920×1080, рендер со scale 2/3 → 1280×720.
 * Крупно три слова, жёлтый ценник с суммой и телефон с настоящим экраном «В магазине».
 * Правый нижний угол оставлен спокойным: там YouTube рисует длительность.
 */
import { AbsoluteFill, Img, staticFile } from "remotion";
import { C, FONT, SCREEN_H, SCREEN_W } from "./kit";

const BEZEL = 14;

function StillPhone({ src }: { src: string }) {
  return (
    <div
      style={{
        width: SCREEN_W + BEZEL * 2,
        height: SCREEN_H + BEZEL * 2,
        padding: BEZEL,
        boxSizing: "border-box",
        borderRadius: 64,
        background: "#0E1116",
        boxShadow:
          "0 50px 90px rgb(5 15 50 / 0.45), inset 0 0 0 2px rgb(255 255 255 / 0.08)",
      }}
    >
      <div
        style={{
          width: SCREEN_W,
          height: SCREEN_H,
          borderRadius: 50,
          overflow: "hidden",
          background: C.paper,
        }}
      >
        <Img
          src={staticFile(`shots/${src}.png`)}
          style={{ width: SCREEN_W, display: "block" }}
        />
      </div>
    </div>
  );
}

function Product({
  src,
  size,
  x,
  y,
  rotate = 0,
}: {
  src: string;
  size: number;
  x: number;
  y: number;
  rotate?: number;
}) {
  return (
    <Img
      src={staticFile(`img/${src}.webp`)}
      style={{
        position: "absolute",
        left: x - size / 2,
        top: y - size / 2,
        width: size,
        height: size,
        objectFit: "contain",
        rotate: `${rotate}deg`,
        filter: "drop-shadow(0 24px 30px rgb(5 15 50 / 0.4))",
      }}
    />
  );
}

export const Thumbnail: React.FC = () => {
  return (
    <AbsoluteFill
      style={{ background: C.blue, overflow: "hidden", fontFamily: FONT }}
    >
      {/* Линия маршрута уходит за край — фон из мира приложения, а не просто заливка. */}
      <svg
        width={1920}
        height={1080}
        style={{ position: "absolute", inset: 0 }}
      >
        <path
          d="M -40 980 C 500 980, 760 700, 1180 640 S 1700 300, 1980 260"
          fill="none"
          stroke={C.blueDeep}
          strokeWidth={46}
          strokeLinecap="round"
        />
      </svg>

      {/* Название */}
      <div
        style={{
          position: "absolute",
          left: 110,
          top: 92,
          display: "flex",
          alignItems: "center",
          gap: 22,
        }}
      >
        <Img
          src={staticFile("img/logo.svg")}
          style={{
            width: 76,
            height: 76,
            borderRadius: 20,
            boxShadow: "0 0 0 4px rgb(255 255 255 / 0.9)",
          }}
        />
        <div
          style={{
            color: C.white,
            fontSize: 46,
            fontWeight: 700,
            letterSpacing: -0.5,
          }}
        >
          Ясная покупка
        </div>
      </div>

      {/* Главное: три слова */}
      <div
        style={{
          position: "absolute",
          left: 100,
          top: 230,
          color: C.white,
          fontSize: 178,
          fontWeight: 800,
          lineHeight: 0.92,
          letterSpacing: -6,
        }}
      >
        Сам
        <br />
        куплю
        <br />
        продукты
      </div>

      {/* Ценник: деньги в приложении живут только на жёлтом */}
      <div
        style={{
          position: "absolute",
          left: 108,
          top: 790,
          rotate: "-3deg",
          display: "flex",
          alignItems: "baseline",
          gap: 22,
          padding: "22px 40px 26px",
          borderRadius: 22,
          background: C.yellow,
          color: C.ink,
          boxShadow: "0 20px 40px rgb(5 15 50 / 0.35)",
        }}
      >
        <span style={{ fontSize: 50, fontWeight: 600 }}>по сертификату</span>
        <span style={{ fontSize: 84, fontWeight: 800, letterSpacing: -2 }}>
          2&nbsp;000&nbsp;₽
        </span>
      </div>

      {/* Телефон с экраном «В магазине» */}
      <div
        style={{
          position: "absolute",
          left: 1250,
          top: 70,
          rotate: "6deg",
        }}
      >
        <StillPhone src="shop-1" />
      </div>

      <Product src="pomidory" size={290} x={1105} y={560} rotate={-8} />
      <Product src="tushenka" size={210} x={1790} y={170} rotate={14} />
      <Product src="hleb" size={230} x={1150} y={900} rotate={-12} />
    </AbsoluteFill>
  );
};
