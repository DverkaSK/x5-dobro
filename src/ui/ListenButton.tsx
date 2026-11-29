import { useEffect, useId } from 'react'
import { t } from '../data'
import { speak, stopSpeaking, useRussianVoice, useSpeaking } from '../a11y/speech'
import { IconSpeaker, IconStop } from './Icons'

/**
 * Кнопка «Послушать» стоит рядом с тем, что читает. Без русского голоса не показывается.
 * compact — только значок (подпись для диктора — label).
 * auto — прочитать сразу, когда текст появился или поменялся (новый товар в магазине).
 */
export function ListenButton({
  text,
  auto = false,
  label,
  compact = false,
  rate,
  className = '',
}: {
  text: string
  auto?: boolean
  label?: string
  compact?: boolean
  rate?: number
  className?: string
}) {
  const id = useId()
  const hasVoice = useRussianVoice()
  const speaking = useSpeaking(id)

  useEffect(() => {
    if (auto && hasVoice) speak(text, id, rate)
  }, [auto, hasVoice, text, id, rate])

  // Ушли с экрана — замолкаем, если говорила эта кнопка.
  useEffect(() => () => stopSpeaking(id), [id])

  if (!hasVoice) return null
  const name = speaking ? t('nav.stop') : (label ?? t('nav.listen'))
  return (
    <button
      type="button"
      className={`btn btn-listen${compact ? ' is-compact' : ''}${speaking ? ' is-speaking' : ''} ${className}`}
      aria-label={compact ? name : undefined}
      onClick={() => (speaking ? stopSpeaking() : void speak(text, id, rate))}
    >
      {speaking ? <IconStop /> : <IconSpeaker />}
      {!compact && <span className="label">{name}</span>}
    </button>
  )
}
