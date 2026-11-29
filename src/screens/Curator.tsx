import { useState } from 'react'
import { t } from '../data'
import { encodePlan, planLink } from '../domain/codec'
import { shareToTelegram, telegramPlanLink, tg } from '../telegram'
import { href } from '../router'
import { useStore } from '../state'
import { IconBook, IconCheck, IconChevron, IconLink, IconPrint, IconShare } from '../ui/Icons'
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
    <Screen narrow title={t('curator.title')} back="" curator>
      <p className="lead">{t('curator.intro')}</p>
      <p className="hint">{t('curator.who')}</p>

      <ol className="curator-steps">
        <li>
          <a href={href('catalog')}>
            <span>{t('curator.step.dishes')}</span>
            <IconChevron />
          </a>
        </li>
        <li>
          <a href={href('plan')}>
            <span>{t('curator.step.list')}</span>
            <IconChevron />
          </a>
        </li>
        <li>
          <span className="cs-static">{t('curator.share')}</span>
        </li>
      </ol>

      {lines.length === 0 ? (
        <p className="callout">{t('curator.empty')}</p>
      ) : (
        <>
          <p className="pill summary-pill" data-testid="curator-summary">
            {t('curator.summary', { dishes: plan.dishes.length, items: lines.length })}
          </p>
          {ready && <MoneyMeter total={total} budget={plan.budget ?? 0} />}

          <section className="card share-card" aria-labelledby="share">
            <h2 id="share">{t('curator.share')}</h2>
            <p className="hint">{t('curator.shareHint')}</p>
            <div className="link-field">
              <label className="visually-hidden" htmlFor="plan-link">
                {t('curator.share')}
              </label>
              <input
                id="plan-link"
                name="plan-link"
                type="text"
                autoComplete="off"
                readOnly
                value={link}
                onFocus={(e) => e.target.select()}
              />
            </div>
            <div className="btn-row">
              <button type="button" className="btn btn-curator" onClick={() => void copy()}>
                {copied ? <IconCheck /> : <IconLink />}
                {t('curator.copy')}
              </button>
              {tg() && (
                <button
                  type="button"
                  className="btn"
                  onClick={() =>
                    shareToTelegram(telegramPlanLink(encodePlan(plan), link), t('curator.tgText'))
                  }
                >
                  <IconShare />
                  {t('curator.tgShare')}
                </button>
              )}
              {!tg() && 'share' in navigator && (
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
            {copied && (
              <p role="status" className="status-ok">
                <IconCheck />
                {t('curator.copied')}
              </p>
            )}
            <div className="qr-wrap">
              <Qr value={link} label={t('curator.qr')} />
            </div>
          </section>

          <ul className="quick-tiles curator-tiles">
            <li>
              <a className="quick-tile tile-curator" href={href('print')}>
                <span className="qt-icon" aria-hidden="true">
                  <IconPrint />
                </span>
                <strong>{t('curator.print')}</strong>
                <small>{t('curator.print.hint')}</small>
              </a>
            </li>
            <li>
              <a className="quick-tile tile-diary" href={href('diary')}>
                <span className="qt-icon" aria-hidden="true">
                  <IconBook />
                </span>
                <strong>{t('curator.diary')}</strong>
                <small>{t('curator.diary.hint')}</small>
              </a>
            </li>
          </ul>
        </>
      )}
    </Screen>
  )
}
