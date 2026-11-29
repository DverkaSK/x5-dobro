import { expect, test, type Page } from '@playwright/test'

/**
 * Вёрстка на узких экранах и с крупным шрифтом — в том числе в окне Telegram Mini App (360–390 px):
 *  - слова не рвутся посередине («Пятёрочк/а»);
 *  - ничего не вылезает за край экрана или карточки;
 *  - текст не вылезает за рамку своей кнопки («С подсказкой» шире кнопки).
 * Веб-адреса (источники фото) переносить можно.
 */

type Scenario = { name: string; open: (page: Page) => Promise<void> }

const go = (hash: string) => async (page: Page) => {
  await page.goto(`./${hash}`)
  // Ссылки #/demo/… сами переходят на нужный экран.
  await page.waitForFunction(() => !/^#\/demo\/(?!tour)/.test(location.hash))
}

const SCENARIOS: Scenario[] = [
  // Сначала — с чистого листа: приветствие и пустой список.
  { name: 'главная с приветствием', open: go('#/') },
  { name: 'пустой список', open: go('#/plan') },
  { name: 'каталог', open: go('#/catalog') },
  { name: 'блюдо', open: go('#/dish/grechka-s-tushenkoy') },
  { name: 'тур', open: go('#/demo/tour') },
  { name: 'список', open: go('#/demo/plan') },
  { name: 'где купить', open: go('#/stores') },
  { name: 'в магазине', open: go('#/demo/shop') },
  { name: 'касса', open: go('#/demo/checkout') },
  {
    name: 'дневник после оплаты',
    open: async (page) => {
      await go('#/demo/checkout')(page)
      await page.getByRole('button', { name: 'Оплата прошла' }).click()
      await page.getByRole('radiogroup').first().waitFor()
    },
  },
  {
    name: 'всё собрали',
    open: async (page) => {
      await go('#/demo/checkout')(page)
      await page.evaluate(() => (location.hash = '#/shop'))
    },
  },
  { name: 'дневник', open: go('#/demo/report') },
  { name: 'куратор', open: go('#/demo/curator') },
  { name: 'печать', open: go('#/demo/print') },
  { name: 'настройки', open: go('#/settings') },
  { name: 'для фонда', open: go('#/fund') },
  { name: 'о проекте', open: go('#/about') },
]

const SIZES: [number, 'normal' | 'large' | 'xlarge'][] = [
  [320, 'normal'],
  [350, 'normal'],
  [360, 'normal'],
  [375, 'normal'],
  [384, 'normal'],
  [414, 'normal'],
  [320, 'large'],
  [360, 'large'],
  [384, 'large'],
  [320, 'xlarge'],
  [360, 'xlarge'],
  [390, 'xlarge'],
]

/** Все нарушения на открытом экране. */
function findProblems(): string[] {
  const out: string[] = []
  const name = (e: Element) =>
    `<${e.tagName.toLowerCase()} class="${e.getAttribute('class') ?? ''}">${(e.textContent ?? '').trim().slice(0, 30)}`
  const root = document.querySelector('main') ?? document.body

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const text = n as Text
    const el = text.parentElement
    if (!el || !el.getClientRects().length || el.closest('a[href^="http"]')) continue
    for (const m of text.data.matchAll(/[^\s -]{4,}/g)) {
      if (/^https?:|\/\//.test(m[0])) continue
      const r = document.createRange()
      r.setStart(text, m.index!)
      r.setEnd(text, m.index! + m[0].length)
      const lines = new Set(
        [...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top)),
      )
      if (lines.size > 1) out.push(`разорвано слово «${m[0]}»`)
    }
  }

  const W = document.documentElement.clientWidth
  const visibleBox = (cs: CSSStyleDeclaration) =>
    cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(cs.borderLeftWidth) > 0
  for (const e of root.querySelectorAll('*')) {
    if (e.closest('svg') && e.tagName !== 'svg') continue
    const r = e.getBoundingClientRect()
    if (!r.width) continue
    let scroller = false
    for (let a = e.parentElement; a; a = a.parentElement) {
      const ox = getComputedStyle(a).overflowX
      if (ox === 'auto' || ox === 'scroll') scroller = true
    }
    if (scroller) continue
    // Край карточки: ближайший предок с фоном.
    let card: Element | null = e.parentElement
    while (card && card !== document.body) {
      if (getComputedStyle(card).backgroundColor !== 'rgba(0, 0, 0, 0)') break
      card = card.parentElement
    }
    const edge = card && card !== document.body ? card.getBoundingClientRect().right : W
    if (r.right > Math.min(W, edge) + 1) out.push(`за краем: ${name(e)}`)

    // Текст шире своей рамки (кнопки, плашки, поля с фоном или обводкой).
    const cs = getComputedStyle(e)
    if (
      !/^(INPUT|TEXTAREA|SELECT|svg|IMG)$/.test(e.tagName) &&
      cs.overflowX === 'visible' &&
      visibleBox(cs) &&
      e.scrollWidth > e.clientWidth + 1
    )
      out.push(`не помещается в рамку: ${name(e)}`)
  }
  return [...new Set(out)].slice(0, 6)
}

for (const [width, font] of SIZES) {
  test(`${width} px, шрифт ${font}: слова целые, всё в пределах экрана и кнопок`, async ({
    page,
  }) => {
    test.skip(test.info().project.name !== 'phone-320', 'ширины задаёт сам тест')
    test.setTimeout(120_000)
    await page.setViewportSize({ width, height: 800 })
    await page.addInitScript((f) => {
      const s = JSON.parse(localStorage.getItem('yasnaya-pokupka:settings') ?? '{}')
      localStorage.setItem('yasnaya-pokupka:settings', JSON.stringify({ ...s, font: f }))
    }, font)
    const problems: string[] = []
    for (const s of SCENARIOS) {
      await s.open(page)
      await page.locator('main h1').first().waitFor()
      // Меряем, когда шрифт загружен и анимации появления закончились.
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})))
      })
      problems.push(...(await page.evaluate(findProblems)).map((p) => `${s.name}: ${p}`))
    }
    expect(problems).toEqual([])
  })
}
