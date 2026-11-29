import { useState } from 'react'
import { t } from '../data'
import { useRussianVoice } from '../a11y/speech'
import { useStore, type FontSize, type Theme } from '../state'
import { Screen } from '../ui/Screen'
import { IconCheck, IconUndo } from '../ui/Icons'
import type { Plan } from '../domain/types'
import { ChoiceGroup, Toggle } from '../ui/Controls'
import { DeptOrder } from '../ui/DeptOrder'

export function Settings() {
  const { state, dispatch } = useStore()
  const { settings } = state
  const hasVoice = useRussianVoice()
  // Отмена вместо подтверждения: очистили по ошибке — вернули одним нажатием.
  const [backup, setBackup] = useState<Plan | null>(null)
  return (
    <Screen narrow title={t('settings.title')} back="">
      <section className="settings-group" aria-labelledby="font">
        <h2 id="font">{t('settings.font')}</h2>
        <ChoiceGroup<FontSize>
          labelledBy="font"
          className="font-options"
          itemClassName="chip"
          value={settings.font}
          options={(['normal', 'large', 'xlarge'] as FontSize[]).map((f) => ({
            value: f,
            label: t(`settings.font.${f}`),
            className: `fs-${f}`,
          }))}
          onChange={(font) => dispatch({ type: 'settings', patch: { font } })}
        />
        <p className="font-preview">{t('settings.preview')}</p>
      </section>

      <section className="settings-group" aria-labelledby="theme">
        <h2 id="theme">{t('settings.theme')}</h2>
        <ChoiceGroup<Theme>
          labelledBy="theme"
          className="font-options"
          itemClassName="chip"
          value={settings.theme}
          options={(['system', 'light', 'dark'] as Theme[]).map((v) => ({
            value: v,
            label: t(`settings.theme.${v}`),
          }))}
          onChange={(theme) => dispatch({ type: 'settings', patch: { theme } })}
        />
      </section>

      <section className="settings-group" aria-labelledby="voice">
        <h2 id="voice">{t('settings.voice')}</h2>
        {hasVoice ? (
          <Toggle
            label={t('settings.autoSpeak')}
            selected={settings.autoSpeak}
            onChange={(autoSpeak) => dispatch({ type: 'settings', patch: { autoSpeak } })}
          />
        ) : (
          <p className="note">{t('settings.noVoice')}</p>
        )}
      </section>

      <section className="settings-group" aria-labelledby="dept-order">
        <h2 id="dept-order">{t('settings.deptOrder')}</h2>
        <p className="hint" id="dept-order-hint">
          {t('settings.deptOrderHint')}
        </p>
        <DeptOrder />
      </section>

      <section className="settings-group" aria-labelledby="money">
        <h2 id="money">{t('settings.money')}</h2>
        <Toggle
          label={t('settings.simpleMoney')}
          selected={settings.simpleMoney}
          describedBy="simple-hint"
          onChange={(simpleMoney) => dispatch({ type: 'settings', patch: { simpleMoney } })}
        />
        <p className="hint" id="simple-hint">
          {t('settings.simpleMoneyHint')}
        </p>
      </section>

      <section className="settings-group" aria-labelledby="data">
        <h2 id="data">{t('settings.data')}</h2>
        <p className="hint">{t('settings.privacy')}</p>
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => {
            setBackup(state.plan)
            dispatch({ type: 'clearPlan' })
          }}
        >
          {t('settings.clear')}
        </button>
        <div role="status" className="undo-row">
          {backup && (
            <>
              <span className="status-ok">
                <IconCheck />
                {t('settings.cleared')}
              </span>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  dispatch({ type: 'replacePlan', plan: backup })
                  setBackup(null)
                }}
              >
                <IconUndo />
                {t('settings.undoClear')}
              </button>
            </>
          )}
        </div>
      </section>
    </Screen>
  )
}
