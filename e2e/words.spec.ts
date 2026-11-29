import { expect, test } from '@playwright/test'

/**
 * Слова не рвутся посередине, и ничего не вылезает за край экрана — на узких телефонах
 * и с крупным шрифтом. Веб-адреса (источники фото) переносить можно.
 */
const ROUTES = [
  '#/',
  '#/catalog',
  '#/dish/grechka-s-tushenkoy',
  '#/demo/plan',
  '#/stores',
  '#/demo/shop',
  '#/demo/checkout',
  '#/demo/diary',
  '#/demo/curator',
  '#/settings',
  '#/fund',
]
const SIZES: [number, 'normal' | 'large' | 'xlarge'][] = [
  [320, 'normal'],
  [350, 'normal'],
  [384, 'normal'],
  [320, 'large'],
  [384, 'large'],
  [320, 'xlarge'],
  [350, 'xlarge'],
  [390, 'xlarge'],
]

for (const [width, font] of SIZES) {
  test(`${width} px, шрифт ${font}: слова целые, всё в пределах экрана`, async ({ page }) => {
    test.skip(test.info().project.name !== 'phone-320', 'ширины задаёт сам тест')
    test.setTimeout(60_000)
    await page.setViewportSize({ width, height: 800 })
    await page.addInitScript((f) => {
      const s = JSON.parse(localStorage.getItem('yasnaya-pokupka:settings') ?? '{}')
      localStorage.setItem('yasnaya-pokupka:settings', JSON.stringify({ ...s, font: f }))
    }, font)
    const problems: string[] = []
    for (const route of ROUTES) {
      await page.goto(`./${route}`)
      await page.locator('main h1').first().waitFor()
      // Меряем, когда шрифт загружен и анимации появления закончились: всё стоит на своих местах.
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {})))
      })
      const found = await page.evaluate(() => {
        const out: string[] = []
        const walker = document.createTreeWalker(
          document.querySelector('main')!,
          NodeFilter.SHOW_TEXT,
        )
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
        for (const e of document.querySelectorAll('main *')) {
          if (e.closest('svg') && e.tagName !== 'svg') continue
          const r = e.getBoundingClientRect()
          if (!r.width) continue
          // Край карточки: ближайший предок с фоном. Вылезать за него тоже нельзя.
          let card: Element | null = e.parentElement
          while (card && card !== document.body) {
            if (getComputedStyle(card).backgroundColor !== 'rgba(0, 0, 0, 0)') break
            card = card.parentElement
          }
          const edge = card && card !== document.body ? card.getBoundingClientRect().right : W
          if (r.right <= Math.min(W, edge) + 1) continue
          const scroller = (() => {
            for (let a = e.parentElement; a; a = a.parentElement) {
              const ox = getComputedStyle(a).overflowX
              if (ox === 'auto' || ox === 'scroll') return true
            }
            return false
          })()
          if (!scroller)
            out.push(
              `за краем экрана: <${e.tagName.toLowerCase()} class="${e.getAttribute('class') ?? ''}">`,
            )
        }
        return [...new Set(out)].slice(0, 5)
      })
      problems.push(...found.map((f) => `${route}: ${f}`))
    }
    expect(problems).toEqual([])
  })
}
