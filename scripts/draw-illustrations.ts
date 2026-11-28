/**
 * Иллюстрации товаров и блюд: npx tsx scripts/draw-illustrations.ts
 * Единый стиль: плоские формы, толстый тёмный контур, 2–3 цвета, без текста на картинке.
 * Упаковка узнаётся по форме (пачка, бутылка, банка, лоток), продукт — по значку внутри.
 * Картинки собственные — их можно передавать вместе с проектом без ограничений.
 */
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { recipeDishes, recipeProducts, type Kit } from './illustrations-recipes'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const O = '#14231c' // контур
const SW = 4

const svg = (inner: string, w = 120, h = 120) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" fill="none" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round">${inner}</svg>\n`

// ---------- Упаковки ----------

/** Пачка с загнутым верхом и круглым окошком для значка. */
const bag = (color: string, glyph: string, top = '#fff') => `
  <path d="M28 30 L36 16 H84 L92 30 V100 a6 6 0 0 1 -6 6 H34 a6 6 0 0 1 -6 -6 Z" fill="${color}"/>
  <path d="M28 30 H92" />
  <path d="M36 16 H84 L88 23 H32 Z" fill="${top}" stroke-width="3"/>
  <circle cx="60" cy="66" r="24" fill="#fff"/>
  <g transform="translate(60 66)">${glyph}</g>`

/** Пакет молока с двускатным верхом. */
const carton = (color: string, glyph: string) => `
  <path d="M34 40 L44 18 H76 L86 40 V104 H34 Z" fill="#fff"/>
  <path d="M34 40 H86 M44 18 L54 40 M76 18 L66 40" />
  <path d="M34 64 H86 V104 H34 Z" fill="${color}"/>
  <g transform="translate(60 84)">${glyph}</g>
  <path d="M52 12 H68 V18 H52 Z" fill="#fff" stroke-width="3"/>`

const bottle = (color: string, liquid: string, glyph = '') => `
  <path d="M50 10 H70 V22 L76 34 V104 a6 6 0 0 1 -6 6 H50 a6 6 0 0 1 -6 -6 V34 L50 22 Z" fill="${liquid}"/>
  <path d="M48 10 H72 V20 H48 Z" fill="${color}"/>
  <path d="M44 56 H76 V86 H44 Z" fill="${color}"/>
  <g transform="translate(60 71)">${glyph}</g>`

const can = (color: string, glyph: string) => `
  <path d="M28 30 V94 a32 10 0 0 0 64 0 V30" fill="${color}"/>
  <ellipse cx="60" cy="30" rx="32" ry="10" fill="#d8dde0"/>
  <ellipse cx="60" cy="30" rx="22" ry="6" stroke-width="2.5"/>
  <path d="M28 50 a32 10 0 0 0 64 0 M28 78 a32 10 0 0 0 64 0" stroke-width="3"/>
  <g transform="translate(60 66)">${glyph}</g>`

const jar = (lid: string, fill: string, glyph = '') => `
  <path d="M34 34 H86 V100 a8 8 0 0 1 -8 8 H42 a8 8 0 0 1 -8 -8 Z" fill="${fill}"/>
  <path d="M30 18 H90 V34 H30 Z" fill="${lid}"/>
  <path d="M42 56 H78 V86 H42 Z" fill="#fff"/>
  <g transform="translate(60 71)">${glyph}</g>`

const tray = (inner: string) => `
  <path d="M10 56 L18 92 H102 L110 56 Z" fill="#e8eef0"/>
  <path d="M14 56 H106" />
  ${inner}
  <path d="M12 52 H108" stroke="#8fb3c7" stroke-width="3" stroke-dasharray="6 5"/>`

const sachet = (color: string, glyph: string) => `
  <path d="M34 22 H86 V100 H34 Z" fill="${color}"/>
  <path d="M34 22 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6 l4 -6 l4 6" stroke-width="3"/>
  <circle cx="60" cy="62" r="18" fill="#fff"/>
  <g transform="translate(60 62)">${glyph}</g>`

const box = (color: string, glyph: string) => `
  <path d="M22 38 L40 22 H98 L98 88 L80 104 H22 Z" fill="${color}"/>
  <path d="M22 38 H80 V104 M80 38 L98 22" />
  <rect x="30" y="50" width="42" height="42" rx="4" fill="#fff"/>
  <g transform="translate(51 71)">${glyph}</g>`

// ---------- Значки внутри упаковок ----------

const dots = (color: string, n = 7, r = 3.2) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    const d = i === 0 ? 0 : 10
    return `<circle cx="${(Math.cos(a) * d).toFixed(1)}" cy="${(Math.sin(a) * d).toFixed(1)}" r="${r}" fill="${color}" stroke-width="1.5"/>`
  }).join('')

const g = {
  grechka: dots('#8a5a1f', 7, 4),
  ris:
    [-8, 0, 8]
      .map(
        (x, i) =>
          `<ellipse cx="${x}" cy="${i % 2 ? 4 : -4}" rx="3" ry="7" fill="#fff" stroke-width="2" transform="rotate(${20 - i * 20} ${x} 0)"/>`,
      )
      .join('') +
    `<ellipse cx="0" cy="10" rx="3" ry="7" fill="#fff" stroke-width="2" transform="rotate(80 0 10)"/>`,
  makarony: `<path d="M-14 -6 q7 -8 14 0 t14 0 M-14 6 q7 -8 14 0 t14 0" stroke="#d9a400" stroke-width="5"/>`,
  vermishel: `<path d="M-14 -10 q14 10 28 0 M-14 0 q14 10 28 0 M-14 10 q14 10 28 0" stroke="#d9a400" stroke-width="3"/>`,
  ovsyanka: [
    [-8, -6],
    [6, -8],
    [-2, 6],
    [10, 6],
  ]
    .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="5" fill="#e9d3a2" stroke-width="2"/>`)
    .join(''),
  granola: `<path d="M-14 0 a14 12 0 0 0 28 0 Z" fill="#fff"/><circle cx="-6" cy="-3" r="4" fill="#b5893b" stroke-width="2"/><circle cx="4" cy="-5" r="4" fill="#8a5a1f" stroke-width="2"/>`,
  fasol: `<path d="M-12 -4 c0 -10 14 -10 12 0 c-2 6 6 6 4 12 c-4 10 -18 4 -16 -12 Z" fill="#a12a1f" stroke-width="2.5"/>`,
  muka: `<path d="M0 16 V-14" stroke-width="3"/>${[-10, -2, 6].map((y) => `<ellipse cx="-5" cy="${y}" rx="4" ry="6" fill="#e9c46a" stroke-width="2" transform="rotate(-30 -5 ${y})"/><ellipse cx="5" cy="${y}" rx="4" ry="6" fill="#e9c46a" stroke-width="2" transform="rotate(30 5 ${y})"/>`).join('')}`,
  sahar: `<rect x="-14" y="-4" width="12" height="12" fill="#fff" stroke-width="2.5"/><rect x="2" y="-4" width="12" height="12" fill="#fff" stroke-width="2.5"/><rect x="-6" y="-16" width="12" height="12" fill="#fff" stroke-width="2.5"/>`,
  sol: `<path d="M-9 -4 H9 V14 H-9 Z" fill="#fff" stroke-width="2.5"/><path d="M-9 -4 Q0 -18 9 -4" fill="#cfd6da" stroke-width="2.5"/><circle cx="-3" cy="-9" r="1" fill="${O}"/><circle cx="3" cy="-9" r="1" fill="${O}"/>`,
  drop: (c: string) =>
    `<path d="M0 -14 C8 -2 10 4 10 7 a10 10 0 0 1 -20 0 c0 -3 2 -9 10 -21 Z" fill="${c}" stroke-width="2.5"/>`,
  leaf: `<path d="M-12 10 C-12 -8 4 -14 12 -12 C14 0 6 12 -12 10 Z M-12 10 L6 -6" fill="#3f7d20" stroke-width="2.5"/>`,
  bubbles: `<circle cx="-6" cy="4" r="6" fill="#fff" stroke-width="2.5"/><circle cx="6" cy="-4" r="5" fill="#fff" stroke-width="2.5"/><circle cx="4" cy="9" r="3" fill="#fff" stroke-width="2"/>`,
  crumbs: dots('#c98b3a', 6, 3.5),
  raisin: `<circle cx="-6" cy="2" r="7" fill="#6b2d4a" stroke-width="2.5"/><circle cx="7" cy="-3" r="7" fill="#e88d2a" stroke-width="2.5"/>`,
  fish: `<path d="M-14 0 C-6 -10 8 -10 12 0 C8 10 -6 10 -14 0 Z M12 0 L18 -7 V7 Z" fill="#9cc3d5" stroke-width="2.5"/><circle cx="-6" cy="-2" r="1.5" fill="${O}"/>`,
  meat: `<path d="M-14 -4 C-14 -14 14 -14 14 -2 C14 10 -2 14 -10 8 C-14 6 -14 2 -14 -4 Z" fill="#c0392b" stroke-width="2.5"/><circle cx="4" cy="-2" r="3" fill="#fff" stroke-width="2"/>`,
  pea: dots('#3f7d20', 5, 4.5),
  tomato: `<circle cx="0" cy="2" r="12" fill="#d9442f" stroke-width="2.5"/><path d="M-5 -10 L0 -6 L5 -10" stroke="#3f7d20" stroke-width="3"/>`,
  milkDrop: `<path d="M0 -12 C7 -2 9 3 9 6 a9 9 0 0 1 -18 0 c0 -3 2 -8 9 -18 Z" fill="#fff" stroke-width="2.5"/>`,
  tea: `<path d="M-12 -6 H8 V6 a8 8 0 0 1 -8 8 H-4 a8 8 0 0 1 -8 -8 Z" fill="#fff" stroke-width="2.5"/><path d="M8 -2 h4 a4 4 0 0 1 0 8 h-4" stroke-width="2.5"/>`,
  honey: `<path d="M-10 -8 h20 l6 10 l-6 10 h-20 l-6 -10 Z" fill="#f2b01e" stroke-width="2.5"/>`,
  mustard: `<path d="M-10 6 C-10 -6 10 -6 10 6 Z" fill="#e0b400" stroke-width="2.5"/>`,
  soy: `<path d="M-8 -10 H8 L4 12 H-4 Z" fill="#5a2e14" stroke-width="2.5"/>`,
}

// ---------- Овощи, фрукты и прочее ----------

const net = (items: string) => `
  <path d="M24 34 Q60 22 96 34 L90 100 Q60 112 30 100 Z" fill="#fff8ea"/>
  ${items}
  <path d="M24 34 Q60 22 96 34 L90 100 Q60 112 30 100 Z M36 32 L44 104 M52 28 L56 108 M68 28 L64 108 M84 32 L76 104 M26 56 Q60 46 94 56 M28 78 Q60 68 92 78" stroke-width="2.5" fill="none" stroke="#c0392b"/>`

const potato = (x: number, y: number, s = 1) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M-16 -4 C-16 -16 6 -18 14 -10 C22 -2 16 14 2 14 C-12 14 -16 8 -16 -4 Z" fill="#d9a85a"/>`
const onion = (x: number, y: number, s = 1) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -20 C2 -14 16 -8 16 4 C16 14 8 18 0 18 C-8 18 -16 14 -16 4 C-16 -8 -2 -14 0 -20 Z M0 18 V22" fill="#d98c3a"/>`
const carrot = (x: number, y: number, r = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-6 -16 H6 L1 26 H-1 Z" fill="#ee7d22"/><path d="M-4 -16 L-8 -26 M0 -16 V-28 M4 -16 L8 -26" stroke="#3f7d20"/></g>`

const products: Record<string, string> = {
  grechka: bag('#8a5a1f', g.grechka),
  ris: bag('#e8eef0', g.ris, '#d8dde0'),
  makarony: bag('#2361a8', g.makarony),
  vermishel: bag('#e6b800', g.vermishel),
  ovsyanka: bag('#b5893b', g.ovsyanka),
  granola: bag('#7a4b8c', g.granola),
  fasol: bag('#a12a1f', g.fasol),
  muka: bag('#f4ecd8', g.muka, '#e9c46a'),
  sahar: bag('#3a7bc8', g.sahar),
  sol: bag('#d8dde0', g.sol),
  'maslo-rast': bottle('#e6b800', '#f8dc6a', g.drop('#f2b01e')),
  specii: sachet('#3f7d20', g.leaf),
  razryhlitel: sachet('#e88d2a', g.bubbles),
  sukhari: bag('#c98b3a', g.crumbs),
  'soevyy-sous': bottle('#a12a1f', '#5a2e14', g.soy),
  gorchitsa: jar('#3a7bc8', '#f0d060', g.mustard),
  hleb: `<path d="M14 70 C14 42 106 42 106 70 V84 a8 8 0 0 1 -8 8 H22 a8 8 0 0 1 -8 -8 Z" fill="#d9a85a"/><path d="M36 56 L44 66 M56 52 L64 62 M76 52 L84 62" stroke-width="3.5"/>`,
  'hleb-tost': `<path d="M24 44 C14 44 12 26 30 24 H90 C108 26 106 44 96 44 V100 H24 Z" fill="#f4dca8"/><path d="M32 48 V94 H88 V48" stroke="#d9a85a" stroke-width="3"/>`,
  'konservy-ryba': can('#2e86ab', g.fish),
  tushenka: can('#a12a1f', g.meat),
  goroshek: can('#3f7d20', g.pea),
  tomat: can('#d9442f', g.tomato),
  sgushenka: can('#3a7bc8', g.milkDrop),
  chay: box('#1f6f43', g.tea),
  myod: jar('#8a5a1f', '#f2b01e', g.honey),
  pechenye: `<circle cx="46" cy="64" r="28" fill="#d9a85a"/><circle cx="74" cy="56" r="28" fill="#e9c27a"/>${[
    [66, 46],
    [80, 50],
    [70, 64],
    [84, 66],
  ]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.5" fill="${O}" stroke="none"/>`)
    .join('')}`,
  sukhofrukty: bag('#e88d2a', g.raisin),
  kartofel: net(potato(48, 60) + potato(72, 74) + potato(52, 86, 0.9)),
  luk: net(onion(48, 64) + onion(72, 78, 0.9)),
  morkov: `<path d="M24 34 H96 V100 a6 6 0 0 1 -6 6 H30 a6 6 0 0 1 -6 -6 Z" fill="#fff8ea"/>${carrot(46, 70, -12)}${carrot(64, 68)}${carrot(80, 72, 12)}<path d="M24 34 H96" />`,
  pomidory: tray(
    `<circle cx="40" cy="56" r="16" fill="#d9442f"/><circle cx="62" cy="52" r="16" fill="#e5553f"/><circle cx="82" cy="58" r="15" fill="#d9442f"/><path d="M58 38 l4 4 l4 -4 M36 42 l4 4 l4 -4 M78 45 l4 4 l4 -4" stroke="#3f7d20" stroke-width="3"/>`,
  ),
  ogurtsy: tray(
    `<rect x="22" y="40" width="72" height="18" rx="9" fill="#4c9a2a"/><rect x="28" y="56" width="70" height="18" rx="9" fill="#3f7d20"/>`,
  ),
  perets: `<path d="M60 26 C80 24 94 40 90 66 C86 92 70 104 60 104 C50 104 34 92 30 66 C26 40 40 24 60 26 Z" fill="#d9442f"/><path d="M60 26 V12 H68" stroke="#3f7d20" stroke-width="5"/><path d="M60 30 C54 50 54 80 60 100" stroke-width="3"/>`,
  zelen: `<path d="M60 108 V60 M60 74 L40 40 M60 70 L80 36 M60 66 L58 28" stroke="#2c6a16" stroke-width="5"/>${[
    [40, 38],
    [80, 34],
    [58, 26],
    [48, 52],
    [72, 50],
  ]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="#4c9a2a"/>`)
    .join('')}<path d="M48 92 H72" stroke="#c0392b" stroke-width="6"/>`,
  yabloki: `<path d="M44 40 C24 30 14 56 22 76 C30 96 44 98 50 92 C56 98 70 96 78 76 C86 56 76 30 56 40 C52 42 48 42 44 40 Z" fill="#c0392b"/><path d="M50 40 C50 30 54 24 58 20" stroke-width="4"/><path d="M56 30 C64 22 74 24 76 28 C68 34 60 34 56 30 Z" fill="#4c9a2a" stroke-width="3"/><circle cx="86" cy="80" r="18" fill="#7fb63a"/>`,
  banany: `<path d="M20 42 C20 92 78 108 106 72 L98 62 C80 82 46 80 38 40 Z" fill="#f2c522"/><path d="M30 52 C38 84 74 92 98 72" stroke-width="3"/><path d="M18 40 l8 -8 l12 6 Z" fill="#8a5a1f" stroke-width="3"/>`,
  limon: `<path d="M20 62 C20 40 40 30 60 30 C80 30 100 40 100 62 C100 84 80 94 60 94 C40 94 20 84 20 62 Z" fill="#f2d522"/><path d="M14 62 l8 0 M98 62 l8 0" stroke-width="5"/>`,
  moloko: carton('#3a7bc8', g.milkDrop),
  kefir: carton('#1f6f43', g.milkDrop),
  yogurt: bottle('#d94f87', '#fff', `<circle r="8" fill="#f2a5c4" stroke-width="2.5"/>`),
  slivki: carton('#e6b800', g.milkDrop),
  'maslo-sliv': `<path d="M18 52 L36 36 H102 V78 L84 94 H18 Z" fill="#f8dc6a"/><path d="M18 52 H84 V94 M84 52 L102 36" /><path d="M30 64 H72" stroke="#2361a8" stroke-width="6"/>`,
  syr: `<path d="M16 84 L92 40 L104 50 V88 H16 Z" fill="#f2c94c"/><path d="M16 84 L104 84" /><circle cx="76" cy="66" r="6" fill="#fff" stroke-width="3"/><circle cx="52" cy="74" r="4" fill="#fff" stroke-width="3"/><circle cx="92" cy="74" r="4" fill="#fff" stroke-width="3"/>`,
  tvorog: bag(
    '#fff',
    `<path d="M-14 6 C-14 -10 14 -10 14 6 Z" fill="#fff" stroke-width="2.5"/><circle cx="-4" cy="-1" r="2" fill="#cfd6da" stroke="none"/><circle cx="5" cy="1" r="2" fill="#cfd6da" stroke="none"/>`,
    '#3a7bc8',
  ),
  yaytsa: `<path d="M10 60 H110 L102 94 H18 Z" fill="#b9c2c6"/>${[26, 48, 70, 92].map((x) => `<ellipse cx="${x}" cy="50" rx="11" ry="14" fill="#fff4e2"/>`).join('')}<path d="M10 60 H110" />`,
  farsh: tray(
    `<path d="M26 60 C20 40 50 36 60 40 C70 34 100 40 94 60 C90 72 30 72 26 60 Z" fill="#d9574a"/><path d="M38 50 q4 -4 8 0 t8 0 t8 0 t8 0 t8 0" stroke="#a12a1f" stroke-width="2.5"/>`,
  ),
  'kurinye-goleni': tray(
    `<g transform="translate(40 56) rotate(-20)"><path d="M-16 -2 C-16 -16 16 -16 16 -2 C16 10 4 12 0 16 L-4 16 C-8 12 -16 10 -16 -2 Z" fill="#e9b06e"/><path d="M-3 16 H3 V26" stroke-width="5"/></g><g transform="translate(80 56) rotate(20)"><path d="M-16 -2 C-16 -16 16 -16 16 -2 C16 10 4 12 0 16 L-4 16 C-8 12 -16 10 -16 -2 Z" fill="#e9b06e"/><path d="M-3 16 H3 V26" stroke-width="5"/></g>`,
  ),
  'kurinoe-file': tray(
    `<path d="M22 56 C22 36 62 34 76 40 C92 46 98 56 90 64 C80 72 26 72 22 56 Z" fill="#f5c9b3"/><path d="M40 52 C54 46 70 48 80 54" stroke="#e0a088" stroke-width="3"/>`,
  ),
  vetchina: tray(
    `<circle cx="44" cy="56" r="18" fill="#f2a5a0"/><circle cx="66" cy="54" r="18" fill="#f5b5b0"/><circle cx="86" cy="58" r="16" fill="#f2a5a0"/>`,
  ),
  bekon: tray(
    `<path d="M22 46 q8 -6 16 0 t16 0 t16 0 t16 0 t12 0 V60 q-6 -6 -12 0 t-16 0 t-16 0 t-16 0 t-16 0 Z" fill="#e5776b"/><path d="M26 52 q8 -4 16 0 t16 0 t16 0 t16 0" stroke="#fff" stroke-width="3"/>`,
  ),
  'ryba-file': box('#2e86ab', g.fish),
  'ovoshchi-zam': `<path d="M24 22 H96 V104 H24 Z" fill="#9cc3d5"/><path d="M24 22 l6 -6 l6 6 l6 -6 l6 6 l6 -6 l6 6 l6 -6 l6 6 l6 -6 l6 6 l6 -6 l6 6" stroke-width="3"/><circle cx="60" cy="62" r="24" fill="#fff"/><g transform="translate(60 62)">${dots('#3f7d20', 3, 4.5)}<rect x="-4" y="6" width="8" height="8" fill="#ee7d22" stroke-width="2"/><rect x="6" y="-12" width="7" height="7" fill="#f2c522" stroke-width="2"/></g><path d="M86 88 l6 6 M92 88 l-6 6 M89 86 v10" stroke="#fff" stroke-width="2.5"/>`,
}

// ---------- Блюда: тарелка сверху ----------

const plate = (food: string, bowl = false) =>
  svg(
    `<ellipse cx="80" cy="66" rx="72" ry="46" fill="#ffffff"/>${
      bowl
        ? '<ellipse cx="80" cy="64" rx="50" ry="32" fill="#e8eef0"/>'
        : '<ellipse cx="80" cy="66" rx="54" ry="34" stroke="#c9d3cd" stroke-width="3"/>'
    }${food}`,
    160,
    120,
  )

const mound = (color: string, dotsColor?: string) =>
  `<path d="M40 72 C40 44 120 44 120 72 C120 84 40 84 40 72 Z" fill="${color}"/>${
    dotsColor
      ? [
          [60, 62],
          [74, 56],
          [88, 60],
          [100, 66],
          [68, 72],
          [84, 70],
          [96, 74],
          [56, 74],
        ]
          .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${dotsColor}" stroke="none"/>`)
          .join('')
      : ''
  }`

const dishes: Record<string, string> = {
  'otvarnaya-grechka': plate(
    mound('#a8743a', '#6e4417') +
      `<path d="M84 54 h14 v8 h-14 Z" fill="#f8dc6a" stroke-width="3"/>`,
  ),
  'grechka-s-tushenkoy': plate(
    mound('#a8743a', '#6e4417') +
      `<path d="M72 56 C76 46 98 46 102 58 C98 66 78 66 72 56 Z" fill="#a12a1f" stroke-width="3"/>`,
  ),
  'yaichnitsa-s-pomidorami-i-zelenyu': plate(
    `<path d="M34 66 C34 40 74 40 78 56 C82 40 126 42 124 66 C122 90 36 92 34 66 Z" fill="#fff"/><circle cx="58" cy="62" r="11" fill="#f2b01e"/><circle cx="100" cy="64" r="11" fill="#f2b01e"/><circle cx="80" cy="80" r="7" fill="#d9442f" stroke-width="3"/><circle cx="70" cy="48" r="6" fill="#d9442f" stroke-width="3"/><path d="M92 46 l4 -4 M110 80 l4 4" stroke="#3f7d20" stroke-width="4"/>`,
  ),
  'kartofelnoe-pyure': plate(
    `<path d="M46 70 C40 48 62 40 80 44 C100 38 122 50 114 72 C108 86 52 88 46 70 Z" fill="#f4dca8"/><path d="M60 60 q10 -8 20 0 t20 0" stroke="#d9a85a" stroke-width="3"/><path d="M76 50 h12 v8 h-12 Z" fill="#f8dc6a" stroke-width="3"/>`,
  ),
  'salat-iz-pomidorov-ogurtsov-i-zeleni': plate(
    `${[
      [56, 58],
      [92, 54],
      [74, 76],
      [104, 74],
    ]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="#d9442f" stroke-width="3"/>`)
      .join('')}${[
      [74, 52],
      [58, 80],
      [96, 84],
      [112, 60],
    ]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#9cd27a" stroke-width="3"/>`)
      .join('')}<path d="M66 66 l6 -6 M86 66 l6 4" stroke="#2c6a16" stroke-width="4"/>`,
  ),
  'goryachie-buterbrody-s-syrom-i-vetchinoy': plate(
    `<rect x="38" y="44" width="42" height="40" rx="6" fill="#d9a85a"/><rect x="84" y="44" width="42" height="40" rx="6" fill="#d9a85a"/><path d="M42 50 h34 v26 h-34 Z M88 50 h34 v26 h-34 Z" fill="#f2c94c" stroke-width="3"/><circle cx="59" cy="63" r="7" fill="#d9442f" stroke-width="3"/><circle cx="105" cy="63" r="7" fill="#d9442f" stroke-width="3"/>`,
  ),
  'zapechyonnye-ovsyanye-hlopya-granola-s-yogurtom-i-bananom': plate(
    `<ellipse cx="80" cy="64" rx="40" ry="24" fill="#fff4f8"/>${[
      [64, 58],
      [76, 54],
      [90, 58],
      [70, 70],
      [96, 68],
    ]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#b5893b" stroke-width="2.5"/>`)
      .join(
        '',
      )}<circle cx="84" cy="70" r="7" fill="#f8e7a0" stroke-width="3"/><circle cx="104" cy="58" r="7" fill="#f8e7a0" stroke-width="3"/>`,
    true,
  ),
  'kompot-iz-yablok-izyuma-i-kuragi': svg(
    `<path d="M56 18 H104 L98 106 H62 Z" fill="#f6c27a"/><path d="M58 40 H102" stroke-width="3"/><circle cx="74" cy="78" r="8" fill="#c0392b" stroke-width="3"/><circle cx="88" cy="92" r="6" fill="#e88d2a" stroke-width="3"/><circle cx="84" cy="62" r="5" fill="#6b2d4a" stroke-width="2.5"/>`,
    160,
    120,
  ),
  oladi: plate(
    `${[78, 68, 58].map((y, i) => `<ellipse cx="${80 + (i - 1) * 4}" cy="${y}" rx="36" ry="13" fill="#e9b46a"/>`).join('')}<path d="M70 50 C76 44 92 46 96 52" stroke="#f2b01e" stroke-width="5"/>`,
  ),
  'kurinyy-bulon-s-yaytsom': plate(
    `<ellipse cx="80" cy="64" rx="40" ry="24" fill="#f6d77a"/><ellipse cx="68" cy="62" rx="10" ry="8" fill="#fff"/><circle cx="68" cy="62" r="4" fill="#f2b01e" stroke-width="2.5"/><ellipse cx="94" cy="66" rx="10" ry="8" fill="#fff"/><circle cx="94" cy="66" r="4" fill="#f2b01e" stroke-width="2.5"/><path d="M78 76 l4 -4 M84 52 l4 4" stroke="#3f7d20" stroke-width="4"/>`,
    true,
  ),
  'kurinyy-sup-s-lapshoy': plate(
    `<ellipse cx="80" cy="64" rx="40" ry="24" fill="#f6d77a"/><path d="M52 60 q8 -6 16 0 t16 0 t16 0 M56 72 q8 -6 16 0 t16 0 t14 0" stroke="#fff4c2" stroke-width="4"/><rect x="66" y="52" width="8" height="8" fill="#ee7d22" stroke-width="2.5"/><rect x="92" y="66" width="8" height="8" fill="#ee7d22" stroke-width="2.5"/><path d="M84 54 l4 4" stroke="#3f7d20" stroke-width="4"/>`,
    true,
  ),
  'makarony-na-slivkah': plate(
    `<path d="M44 66 C44 46 116 46 116 66 C116 84 44 86 44 66 Z" fill="#fff4d6"/><path d="M52 60 C64 52 74 72 86 60 S108 56 112 66 M50 72 C62 66 76 82 92 70 S110 72 112 76 M60 54 C72 50 82 62 98 54" stroke="#e6b800" stroke-width="4"/><rect x="70" y="62" width="10" height="6" fill="#e5776b" stroke-width="2.5"/><rect x="96" y="58" width="10" height="6" fill="#e5776b" stroke-width="2.5"/>`,
  ),
  kotlety: plate(
    `<ellipse cx="62" cy="62" rx="22" ry="15" fill="#8a5a1f"/><ellipse cx="100" cy="68" rx="22" ry="15" fill="#9b6a2f"/><path d="M50 58 q12 -6 24 0 M88 64 q12 -6 24 0" stroke="#5a3a12" stroke-width="3"/>`,
  ),
  'ris-s-ovoschami-i-soevym-sousom': plate(
    mound('#fff', '#cfd6da') +
      `<circle cx="66" cy="62" r="4" fill="#4c9a2a" stroke-width="2"/><circle cx="92" cy="58" r="4" fill="#4c9a2a" stroke-width="2"/><rect x="76" y="66" width="8" height="6" fill="#d9442f" stroke-width="2"/><rect x="100" y="66" width="8" height="6" fill="#d9442f" stroke-width="2"/>`,
  ),
  'rybnye-palochki': plate(
    `${[50, 64, 78].map((y, i) => `<rect x="${44 + i * 4}" y="${y - 6}" width="56" height="14" rx="6" fill="#e9a84a" transform="rotate(-6 ${72 + i * 4} ${y})"/>`).join('')}<circle cx="112" cy="58" r="8" fill="#9cd27a" stroke-width="3"/><rect x="106" y="72" width="16" height="6" fill="#ee7d22" stroke-width="2.5"/>`,
  ),
  'zapechyonnye-kurinye-nozhki-v-spetsiyah': plate(
    `<g transform="translate(62 64) rotate(-30)"><path d="M-20 -2 C-20 -18 20 -18 20 -2 C20 12 6 14 0 18 L-4 18 C-10 14 -20 12 -20 -2 Z" fill="#c9792e"/><path d="M-3 18 H3 V30" stroke-width="6"/></g><g transform="translate(100 64) rotate(30)"><path d="M-20 -2 C-20 -18 20 -18 20 -2 C20 12 6 14 0 18 L-4 18 C-10 14 -20 12 -20 -2 Z" fill="#b5651d"/><path d="M-3 18 H3 V30" stroke-width="6"/></g>`,
  ),
  'sharlotka-s-yablokami': svg(
    `<ellipse cx="80" cy="84" rx="66" ry="22" fill="#ffffff"/><path d="M28 54 V78 C28 92 132 92 132 78 V54" fill="#e9b46a"/><ellipse cx="80" cy="54" rx="52" ry="18" fill="#f4cf8a"/><path d="M80 54 L132 54 M80 54 L120 40" stroke-width="3"/>${[
      [60, 50],
      [96, 60],
      [70, 60],
    ]
      .map(
        ([x, y]) => `<path d="M${x - 8} ${y} a8 5 0 0 0 16 0" fill="#f6e3b0" stroke-width="2.5"/>`,
      )
      .join('')}`,
    160,
    120,
  ),
}

const kit: Kit = {
  O,
  svg,
  bag,
  bottle,
  sachet,
  box,
  tray,
  plate,
  mound,
  dots,
  tomato: g.tomato,
  milkDrop: g.milkDrop,
}
Object.assign(products, recipeProducts(kit))
Object.assign(dishes, recipeDishes(kit))

for (const [id, inner] of Object.entries(products)) {
  writeFileSync(join(ROOT, 'public/img/products', `${id}.svg`), svg(inner))
}
for (const [id, content] of Object.entries(dishes)) {
  writeFileSync(join(ROOT, 'public/img/dishes', `${id}.svg`), content)
}
console.log(
  `Нарисовано: товаров ${Object.keys(products).length}, блюд ${Object.keys(dishes).length}`,
)
