import { catalog, t } from '../data'
import { href } from '../router'
import { Screen } from '../ui/Screen'
import { IconCheck, IconPlay } from '../ui/Icons'

const list = (prefix: string, n: number) =>
  Array.from({ length: n }, (_, i) => t(`${prefix}.${i + 1}`))

/**
 * Магазины на карте и где сертификат временно не принимают — из public/data/stores.json.
 * Файл весит 1,4 МБ, поэтому здесь числа, а тест сверяет их с файлом (src/screens/fund.test.ts).
 */
export const STORE_COUNTS = { stores: 18623, blocked: 330 }

const num = (n: number) => n.toLocaleString('ru-RU')

/** Страница для фонда и жюри: суть за 10 секунд, цифры, задача словами фонда, польза, ограничения, пилот. */
export function FundPage() {
  const numbers = [
    [catalog.dishes.filter((d) => d.prostoSlug).length, 'fund.n.recipes'],
    [catalog.products.length, 'fund.n.products'],
    [catalog.regions.length, 'fund.n.regions'],
    [STORE_COUNTS.stores, 'fund.n.stores'],
    [STORE_COUNTS.blocked, 'fund.n.blocked'],
    [0, 'fund.n.servers'],
  ] as const

  return (
    <Screen narrow title={t('fund.title')} back="#/about">
      <div className="fund-hero">
        <p className="fund-lead">{t('fund.lead')}</p>
        <div className="fund-cta">
          <a className="btn btn-primary btn-big" href={href('demo', 'tour')}>
            <IconPlay />
            {t('fund.tour')}
          </a>
          <a className="btn btn-secondary btn-big" href={href('demo')}>
            {t('fund.open')}
          </a>
        </div>
        <p className="note">{t('fund.meta')}</p>
      </div>

      <section aria-labelledby="numbers">
        <h2 id="numbers">{t('fund.numbers.title')}</h2>
        <dl className="fund-numbers">
          {numbers.map(([n, key]) => (
            <div key={key}>
              <dt>{t(key)}</dt>
              <dd>{num(n)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="problem">
        <h2 id="problem">{t('fund.problem.title')}</h2>
        <p className="prose">{t('fund.problem.text')}</p>
        <figure className="fund-quote">
          <blockquote>
            <p>{t('fund.problem.quote1')}</p>
            <p>{t('fund.problem.quote2')}</p>
          </blockquote>
          <figcaption>{t('fund.problem.source')}</figcaption>
        </figure>
        <figure className="fund-quote fund-fact">
          <blockquote>
            <p>{t('fund.problem.fact')}</p>
          </blockquote>
          <figcaption>{t('fund.problem.factSource')}</figcaption>
        </figure>
      </section>

      <section aria-labelledby="how">
        <h2 id="how">{t('fund.how.title')}</h2>
        <ol className="steps fund-steps">
          {list('fund.how', 5).map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="gets">
        <h2 id="gets">{t('fund.gets.title')}</h2>
        <ul className="fund-gets">
          {[1, 2, 3, 4].map((i) => (
            <li key={i}>
              <span className="fund-gets-icon" aria-hidden="true">
                <IconCheck />
              </span>
              <div>
                <strong>{t(`fund.gets.${i}.t`)}</strong>
                <p>{t(`fund.gets.${i}`)}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="limits">
        <h2 id="limits">{t('fund.limits.title')}</h2>
        <ul className="prose-block fund-limits">
          {list('fund.limits', 5).map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="pilot">
        <h2 id="pilot">{t('fund.pilot.title')}</h2>
        <ol className="steps fund-steps">
          {list('fund.pilot', 5).map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="more">
        <h2 id="more">{t('fund.more.title')}</h2>
        <ul className="prose-block">
          {list('fund.more', 3).map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="demo" className="card demo-card">
        <h2 id="demo">{t('fund.demo.title')}</h2>
        <div className="demo-links">
          {(['plan', 'shop', 'checkout', 'curator', 'report'] as const).map((k) => (
            <a key={k} className="btn btn-secondary" href={href('demo', k)}>
              {t(`fund.demo.${k}`)}
            </a>
          ))}
        </div>
        <p className="note demo-note">{t('fund.demo.note')}</p>
      </section>
    </Screen>
  )
}
