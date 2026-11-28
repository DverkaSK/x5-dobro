/**
 * Иллюстрации для товаров и блюд, добавленных, чтобы покрыть все «Ясные рецепты».
 * Подключается из draw-illustrations.ts, стиль общий.
 */
export interface Kit {
  O: string
  svg: (inner: string, w?: number, h?: number) => string
  bag: (color: string, glyph: string, top?: string) => string
  bottle: (color: string, liquid: string, glyph?: string) => string
  sachet: (color: string, glyph: string) => string
  box: (color: string, glyph: string) => string
  tray: (inner: string) => string
  plate: (food: string, bowl?: boolean) => string
  mound: (color: string, dotsColor?: string) => string
  dots: (color: string, n?: number, r?: number) => string
  tomato: string
  milkDrop: string
}

const at = (pts: [number, number][], f: (x: number, y: number) => string) =>
  pts.map(([x, y]) => f(x, y)).join('')

export function recipeProducts(k: Kit): Record<string, string> {
  const { O, bag, bottle, sachet, box, tray, dots } = k
  return {
    chesnok: `<path d="M60 22 C64 34 92 44 92 72 C92 96 74 104 60 104 C46 104 28 96 28 72 C28 44 56 34 60 22 Z" fill="#f4efe6"/><path d="M60 22 V14 M48 50 C44 70 46 90 54 102 M72 50 C76 70 74 90 66 102" stroke-width="3"/>`,
    imbir: `<path d="M22 70 C18 56 34 48 46 56 C50 42 70 40 74 54 C86 46 102 54 98 70 C96 86 80 90 68 84 C58 94 34 92 28 82 C24 80 22 76 22 70 Z" fill="#e3b867"/><path d="M46 64 l6 4 M72 64 l6 -4" stroke-width="3"/>`,
    grusha: `<path d="M60 26 C70 26 70 46 76 54 C88 66 92 86 80 98 C70 108 50 108 40 98 C28 86 32 66 44 54 C50 46 50 26 60 26 Z" fill="#b8c93a"/><path d="M60 26 C60 18 64 14 68 12" stroke-width="4"/><path d="M64 22 C72 14 82 16 84 20 C76 26 68 26 64 22 Z" fill="#4c9a2a" stroke-width="3"/>`,
    vinograd: tray(
      at(
        [
          [34, 46],
          [50, 44],
          [66, 46],
          [82, 46],
          [42, 58],
          [58, 58],
          [74, 58],
          [90, 56],
          [50, 70],
          [66, 70],
        ],
        (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="#8bc34a" stroke-width="3"/>`,
      ),
    ),
    kivi:
      `<circle cx="44" cy="66" r="26" fill="#8a6a3a"/><circle cx="78" cy="62" r="26" fill="#7fb63a"/><circle cx="78" cy="62" r="8" fill="#f4efc8" stroke-width="2.5"/>` +
      Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4
        return `<circle cx="${(78 + Math.cos(a) * 14).toFixed(1)}" cy="${(62 + Math.sin(a) * 14).toFixed(1)}" r="1.8" fill="${O}" stroke="none"/>`
      }).join(''),
    baklazhan: `<path d="M36 46 C52 34 72 40 84 58 C98 80 92 104 70 104 C48 104 40 86 34 72 C30 62 30 52 36 46 Z" fill="#5b2a6e"/><path d="M30 40 C36 30 48 30 52 38 C46 44 38 46 30 40 Z M40 36 L30 22" fill="#3f7d20"/>`,
    kabachok: `<rect x="18" y="48" width="88" height="30" rx="15" fill="#7fb63a" transform="rotate(-12 62 63)"/><path d="M98 44 L110 38" stroke="#3f7d20" stroke-width="6"/><path d="M30 66 L96 52" stroke="#b9d77a" stroke-width="3"/>`,
    tykva: `<path d="M60 36 C82 30 108 42 108 70 C108 96 84 104 60 100 C36 104 12 96 12 70 C12 42 38 30 60 36 Z" fill="#ee8a22"/><path d="M60 36 C48 50 48 88 60 100 C72 88 72 50 60 36 Z" fill="#f29f3a"/><path d="M60 36 V22 H66" stroke="#3f7d20" stroke-width="5"/>`,
    'salat-aysberg': `<circle cx="60" cy="66" r="38" fill="#b9e08a"/><path d="M30 60 C44 50 54 70 60 56 C66 70 78 50 90 60 M34 82 C46 72 56 88 62 76 C70 88 80 74 88 82" stroke="#5f9e2c" stroke-width="3"/>`,
    shampinony: tray(
      at(
        [
          [38, 52],
          [62, 48],
          [86, 54],
        ],
        (x, y) =>
          `<path d="M${x - 14} ${y} a14 11 0 0 1 28 0 Z" fill="#f2ece2"/><rect x="${x - 5}" y="${y}" width="10" height="10" fill="#e3d8c6" stroke-width="3"/>`,
      ),
    ),
    orekhi: bag(
      '#8a5a1f',
      `<path d="M-12 2 C-12 -10 2 -12 4 -2 C12 -4 14 8 6 12 C2 16 -12 14 -12 2 Z" fill="#c98b3a" stroke-width="2.5"/>`,
    ),
    'sakharnaya-pudra': bag(
      '#f2f2f2',
      `<path d="M-14 8 C-14 -8 14 -8 14 8 Z" fill="#fff" stroke-width="2.5"/>${dots('#cfd6da', 5, 2)}`,
      '#d94f87',
    ),
    zhelatin: sachet(
      '#3a7bc8',
      `<rect x="-10" y="-8" width="20" height="16" rx="3" fill="#f6e3b0" stroke-width="2.5"/>`,
    ),
    drozhzhi: sachet(
      '#c0392b',
      `<path d="M-12 6 C-14 -6 -4 -10 0 -4 C4 -12 14 -6 12 6 Z" fill="#e9c27a" stroke-width="2.5"/>`,
    ),
    'maslo-oliv': bottle(
      '#3f7d20',
      '#c7c94a',
      `<ellipse rx="7" ry="9" fill="#556b2f" stroke-width="2.5"/>`,
    ),
    balzamik: bottle(O, '#4a1f1f', `<circle r="6" fill="#6b2d4a" stroke-width="2.5"/>`),
    mayonez: `<path d="M30 34 H90 L84 104 H36 Z" fill="#fff"/><path d="M44 18 H76 V34 H44 Z" fill="#3a7bc8"/><path d="M36 60 H86 V84 H36 Z" fill="#f2c94c"/><path d="M50 72 q10 -8 20 0" stroke-width="3"/>`,
    ketchup: bottle('#3f7d20', '#d9442f', k.tomato),
    sukhariki: bag(
      '#e6b800',
      `<rect x="-12" y="-10" width="10" height="10" fill="#d9a85a" stroke-width="2.5"/><rect x="2" y="-4" width="10" height="10" fill="#d9a85a" stroke-width="2.5"/><rect x="-6" y="4" width="10" height="10" fill="#d9a85a" stroke-width="2.5"/>`,
    ),
    gazirovka: bottle(
      '#2e86ab',
      '#d6ecf5',
      `<circle cx="-5" cy="-4" r="3" fill="#fff" stroke-width="2"/><circle cx="4" cy="3" r="4" fill="#fff" stroke-width="2"/>`,
    ),
    'yogurt-grech': `<path d="M30 40 H90 L84 104 H36 Z" fill="#fff"/><path d="M26 30 H94 V40 H26 Z" fill="#2361a8"/><path d="M34 64 H86 V86 H34 Z" fill="#2361a8"/><g transform="translate(60 75)">${k.milkDrop}</g>`,
    mozzarella: `<path d="M18 50 H102 L96 96 H24 Z" fill="#9cc3d5"/><circle cx="42" cy="66" r="14" fill="#fff"/><circle cx="72" cy="62" r="14" fill="#fff"/><circle cx="58" cy="80" r="12" fill="#fff"/>`,
    'perepelinye-yaytsa':
      `<path d="M8 64 H112 L104 96 H16 Z" fill="#b9c2c6"/>` +
      [22, 40, 58, 76, 94]
        .map(
          (x) =>
            `<ellipse cx="${x}" cy="56" rx="8" ry="10" fill="#f4ead8"/><circle cx="${x - 2}" cy="54" r="2" fill="#6b4a2a" stroke="none"/><circle cx="${x + 3}" cy="59" r="1.6" fill="#6b4a2a" stroke="none"/>`,
        )
        .join('') +
      `<path d="M8 64 H112" />`,
    govyadina: tray(
      `<path d="M24 58 C20 40 46 34 62 40 C78 32 100 40 96 56 C92 70 30 72 24 58 Z" fill="#b0302a"/><path d="M40 50 C52 46 66 56 82 50" stroke="#f2c2b8" stroke-width="3"/>`,
    ),
    brokkoli: box(
      '#3f7d20',
      `<path d="M0 14 V2" stroke-width="4"/>` +
        at(
          [
            [-7, -4],
            [7, -4],
            [0, -10],
            [-9, 4],
            [9, 4],
          ],
          (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="#4c9a2a" stroke-width="2"/>`,
        ),
    ),
  }
}

export function recipeDishes(k: Kit): Record<string, string> {
  const { svg, plate, mound } = k
  const cake = (body: string, top: string, extra: string) =>
    svg(
      `<ellipse cx="80" cy="84" rx="66" ry="22" fill="#ffffff"/><path d="M28 52 V78 C28 92 132 92 132 78 V52" fill="${body}"/><ellipse cx="80" cy="52" rx="52" ry="18" fill="${top}"/>${extra}`,
      160,
      120,
    )
  const glass = (fill: string, extra: string) =>
    svg(`<path d="M50 18 H110 L102 106 H58 Z" fill="${fill}"/>${extra}`, 160, 120)
  return {
    'chay-s-imbiryom-i-myodom': svg(
      `<path d="M44 40 H104 V92 a12 12 0 0 1 -12 12 H56 a12 12 0 0 1 -12 -12 Z" fill="#c9792e"/><path d="M104 54 h10 a10 10 0 0 1 0 20 h-10" /><circle cx="64" cy="58" r="8" fill="#f2d522" stroke-width="3"/><path d="M78 62 l12 -4 l6 6 Z" fill="#e3b867" stroke-width="3"/>`,
      160,
      120,
    ),
    'desert-iz-pechenya-yogurta-i-fruktov': glass(
      '#fff',
      `<path d="M54 82 H106" /><path d="M56 96 L104 96" stroke="#8a5a1f" stroke-width="8"/><path d="M54 60 H106" stroke="#f2b01e" stroke-width="4"/>` +
        at(
          [
            [70, 42],
            [88, 40],
            [78, 30],
          ],
          (x, y) => `<circle cx="${x}" cy="${y}" r="7" fill="#8bc34a" stroke-width="3"/>`,
        ),
    ),
    'fruktovyy-salat-s-yogurtom': plate(
      (
        [
          [62, 58, '#c0392b'],
          [84, 52, '#b8c93a'],
          [100, 64, '#f2c522'],
          [72, 74, '#7fb63a'],
          [92, 78, '#c0392b'],
        ] as [number, number, string][]
      )
        .map(
          ([x, y, c]) =>
            `<rect x="${x - 7}" y="${y - 7}" width="14" height="14" rx="3" fill="${c}" stroke-width="3"/>`,
        )
        .join('') + `<path d="M54 68 q20 12 52 0" stroke="#fff" stroke-width="5"/>`,
      true,
    ),
    'limonad-iz-limona-i-myaty': glass(
      '#fdf6b5',
      `<path d="M52 36 H108" stroke-width="3"/><circle cx="80" cy="66" r="14" fill="#f2d522" stroke-width="3"/><path d="M80 52 V80 M66 66 H94" stroke-width="2"/><path d="M92 24 C100 16 112 18 112 24 C104 30 96 30 92 24 Z" fill="#4c9a2a" stroke-width="3"/>`,
    ),
    'gulyash-iz-govyadiny-s-podlivoy': plate(
      `<path d="M44 66 C44 46 116 46 116 66 C116 84 44 86 44 66 Z" fill="#a8432a"/>` +
        at(
          [
            [64, 60],
            [84, 56],
            [98, 66],
            [74, 72],
            [90, 76],
          ],
          (x, y) =>
            `<rect x="${x - 7}" y="${y - 6}" width="14" height="12" rx="3" fill="#6e2a1a" stroke-width="3"/>`,
        ),
    ),
    'rybnaya-zapekanka-s-syrom-i-slivkami': svg(
      `<ellipse cx="80" cy="84" rx="66" ry="22" fill="#ffffff"/><rect x="26" y="42" width="108" height="48" rx="12" fill="#e9eef0"/><rect x="34" y="48" width="92" height="36" rx="8" fill="#f2c94c"/><path d="M44 60 q10 -6 20 0 t20 0 t20 0 t14 0" stroke="#d9a400" stroke-width="3"/>`,
      160,
      120,
    ),
    'salat-s-kuritsey': plate(
      `<path d="M44 70 C40 50 70 42 82 48 C100 40 122 52 114 72 C108 86 50 88 44 70 Z" fill="#b9e08a"/>` +
        at(
          [
            [66, 60],
            [94, 58],
          ],
          (x, y) => `<path d="M${x - 10} ${y} h20 v8 h-20 Z" fill="#f5c9b3" stroke-width="3"/>`,
        ) +
        `<circle cx="80" cy="74" r="6" fill="#d9442f" stroke-width="3"/><ellipse cx="104" cy="72" rx="6" ry="7" fill="#f4ead8" stroke-width="3"/>`,
    ),
    'salat-s-zapechyonnymi-ovoschami': plate(
      (
        [
          [60, 58, '#5b2a6e'],
          [80, 54, '#d9442f'],
          [100, 60, '#7fb63a'],
          [70, 74, '#ee8a22'],
          [92, 76, '#5b2a6e'],
        ] as [number, number, string][]
      )
        .map(
          ([x, y, c]) =>
            `<ellipse cx="${x}" cy="${y}" rx="10" ry="8" fill="${c}" stroke-width="3"/>`,
        )
        .join(''),
    ),
    'pitstsa-s-vetchinoy-i-gribami': svg(
      `<circle cx="80" cy="62" r="52" fill="#e9b46a"/><circle cx="80" cy="62" r="42" fill="#d9442f"/>` +
        at(
          [
            [62, 48],
            [96, 52],
            [72, 80],
          ],
          (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="#fff" stroke-width="3"/>`,
        ) +
        at(
          [
            [88, 74],
            [60, 64],
            [98, 36],
          ],
          (x, y) => `<circle cx="${x}" cy="${y}" r="7" fill="#f2a5a0" stroke-width="3"/>`,
        ) +
        `<path d="M80 62 L80 10 M80 62 L125 85" stroke-width="3"/>`,
      160,
      120,
    ),
    'tykvennyy-krem-sup': plate(
      `<ellipse cx="80" cy="64" rx="40" ry="24" fill="#f29f3a"/><path d="M60 62 q20 10 40 0" stroke="#fff4d6" stroke-width="4"/><circle cx="92" cy="56" r="3" fill="#3f7d20" stroke="none"/><circle cx="70" cy="70" r="3" fill="#3f7d20" stroke="none"/>`,
      true,
    ),
    'plov-v-multivarke': plate(
      mound('#e9b46a', '#ee7d22') +
        `<rect x="70" y="52" width="10" height="8" fill="#8a3a1f" stroke-width="2.5"/><rect x="92" y="60" width="10" height="8" fill="#8a3a1f" stroke-width="2.5"/>`,
    ),
    'pirog-s-kuritsey-i-brokkoli': cake(
      '#d9a85a',
      '#f6e3b0',
      at(
        [
          [64, 50],
          [92, 54],
          [80, 44],
        ],
        (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="#4c9a2a" stroke-width="2.5"/>`,
      ) + `<circle cx="104" cy="48" r="5" fill="#d9442f" stroke-width="2.5"/>`,
    ),
    'sladkiy-pirog-s-myagkoy-kremovoy-nachinkoy': cake(
      '#8a5a1f',
      '#fff8ee',
      `<path d="M80 52 L132 52 M80 52 L120 38" stroke-width="3"/>`,
    ),
    'zapechennoe-rybnoe-file-s-pomidorami-i-syrom': plate(
      `<path d="M40 64 C50 46 104 44 120 58 C110 80 56 84 40 64 Z" fill="#f2c94c"/>` +
        at(
          [
            [64, 60],
            [84, 56],
            [102, 62],
          ],
          (x, y) => `<circle cx="${x}" cy="${y}" r="7" fill="#d9442f" stroke-width="3"/>`,
        ),
    ),
  }
}
