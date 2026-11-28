import { useState } from 'react'
import { t } from '../data'
import { useRussianVoice } from '../a11y/speech'
import { useStore, type FontSize } from '../state'
import { Screen } from '../ui/Screen'

export function Settings() {
  const { state, dispatch } = useStore()
  const { settings } = state
  const hasVoice = useRussianVoice()
  const [cleared, setCleared] = useState(false)
  return (
    <Screen title={t('settings.title')} back="">
      <h2 id="font">{t('settings.font')}</h2>
      <div className="chips" role="radiogroup" aria-labelledby="font">
        {(['normal', 'large', 'xlarge'] as FontSize[]).map((f) => (
          <button
            key={f}
            type="button"
            role="radio"
            className="chip"
            aria-checked={settings.font === f}
            onClick={() => dispatch({ type: 'settings', patch: { font: f } })}
          >
            {t(`settings.font.${f}`)}
          </button>
        ))}
      </div>

      {hasVoice ? (
        <label className="check">
          <input
            type="checkbox"
            checked={settings.autoSpeak}
            onChange={(e) => dispatch({ type: 'settings', patch: { autoSpeak: e.target.checked } })}
          />
          {t('settings.autoSpeak')}
        </label>
      ) : (
        <p className="note">{t('settings.noVoice')}</p>
      )}

      <label className="check">
        <input
          type="checkbox"
          checked={settings.simpleMoney}
          onChange={(e) => dispatch({ type: 'settings', patch: { simpleMoney: e.target.checked } })}
        />
        {t('settings.simpleMoney')}
      </label>
      <p className="note">{t('settings.simpleMoneyHint')}</p>

      <hr style={{ border: 0, borderTop: '2px solid var(--line)', margin: '1.5rem 0' }} />
      <button
        type="button"
        className="btn btn-danger"
        onClick={() => {
          dispatch({ type: 'clearPlan' })
          setCleared(true)
        }}
      >
        {t('settings.clear')}
      </button>
      {cleared && <p role="status">{t('settings.cleared')}</p>}
      <p className="note" style={{ marginTop: '1.5rem' }}>
        {t('settings.privacy')}
      </p>
    </Screen>
  )
}
