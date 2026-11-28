import { t } from '../data'
import { href } from '../router'
import { Screen } from '../ui/Screen'

const list = (prefix: string, n: number) =>
  Array.from({ length: n }, (_, i) => t(`${prefix}.${i + 1}`))

/** Одна страница для фонда, НКО и жюри: задача словами фонда, как работает, внедрение, примеры. */
export function FundPage() {
  return (
    <Screen title={t('fund.title')} back="#/about" curator>
      <section aria-labelledby="problem">
        <h2 id="problem">{t('fund.problem.title')}</h2>
        <p>{t('fund.problem.1')}</p>
        {['fund.problem.quote1', 'fund.problem.quote2', 'fund.problem.quote3'].map((k) => (
          <blockquote key={k} className="callout info" style={{ margin: '0 0 0.75rem' }}>
            {t(k)}
          </blockquote>
        ))}
      </section>

      <section aria-labelledby="how">
        <h2 id="how">{t('fund.how.title')}</h2>
        <ol className="steps">
          {list('fund.how', 5).map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="use">
        <h2 id="use">{t('fund.use.title')}</h2>
        <ul>
          {list('fund.use', 4).map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="deploy">
        <h2 id="deploy">{t('fund.deploy.title')}</h2>
        <ul>
          {list('fund.deploy', 4).map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="demo" className="card">
        <h2 id="demo">{t('fund.demo.title')}</h2>
        <div className="btn-row">
          {(['plan', 'shop', 'checkout', 'curator', 'report'] as const).map((k) => (
            <a key={k} className="btn" href={href('demo', k)}>
              {t(`fund.demo.${k}`)}
            </a>
          ))}
        </div>
        <p className="note" style={{ marginTop: '0.75rem' }}>
          {t('fund.demo.note')}
        </p>
      </section>
    </Screen>
  )
}
