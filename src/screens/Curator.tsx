import { useState } from 'react'
import { t } from '../data'
import { planLink } from '../domain/codec'
import { href } from '../router'
import { useStore } from '../state'
import { IconBook, IconPrint, IconShare } from '../ui/Icons'
import { MoneyMeter } from '../ui/Money'
import { Qr } from '../ui/Qr'
import { Screen } from '../ui/Screen'
import { usePlan } from '../usePlan'

export function Curator() {
  const { state } = useStore()
  const { plan } = state
  const { lines, total, ready } = usePlan()
  const [copied, setCopied] = useState(false)
  const link = planLink(plan)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      // Буфер обмена недоступен — выделяем ссылку, чтобы скопировать вручную.
      const input = document.getElementById('plan-link') as HTMLInputElement | null
      input?.select()
    }
  }

  return (
    <Screen title={t('curator.title')} back="" curator speech={t('curator.speak')}>
      <p>{t('curator.intro')}</p>
      <p className="note">{t('curator.who')}</p>

      <ol className="steps">
        <li>
          <div>
            <a className="btn" href={href('catalog')}>
              {t('curator.step.dishes')}
            </a>
          </div>
        </li>
        <li>
          <div>
            <a className="btn" href={href('plan')}>
              {t('curator.step.list')}
            </a>
          </div>
        </li>
        <li>
          <div>
            <strong>{t('curator.share')}</strong>
          </div>
        </li>
      </ol>

      {lines.length === 0 ? (
        <p className="callout">{t('curator.empty')}</p>
      ) : (
        <>
          <p data-testid="curator-summary">
            {t('curator.summary', { dishes: plan.dishes.length, items: lines.length })}
          </p>
          {ready && <MoneyMeter total={total} budget={plan.budget ?? 0} />}

          <section className="card" aria-labelledby="share">
            <h2 id="share">{t('curator.share')}</h2>
            <p className="note">{t('curator.shareHint')}</p>
            <label className="field">
              <span className="visually-hidden">{t('curator.share')}</span>
              <input
                id="plan-link"
                type="text"
                readOnly
                value={link}
                onFocus={(e) => e.target.select()}
              />
            </label>
            <div className="btn-row">
              <button type="button" className="btn btn-curator" onClick={() => void copy()}>
                {t('curator.copy')}
              </button>
              {'share' in navigator && (
                <button
                  type="button"
                  className="btn"
                  onClick={() =>
                    void navigator.share({ title: t('app.title'), url: link }).catch(() => {})
                  }
                >
                  <IconShare />
                  {t('curator.shareNative')}
                </button>
              )}
            </div>
            {copied && <p role="status">{t('curator.copied')}</p>}
            <Qr value={link} label={t('curator.qr')} />
          </section>

          <div className="btn-row">
            <a className="btn" href={href('print')}>
              <IconPrint />
              {t('curator.print')}
            </a>
            <a className="btn" href={href('diary')}>
              <IconBook />
              {t('curator.diary')}
            </a>
          </div>
        </>
      )}
    </Screen>
  )
}
