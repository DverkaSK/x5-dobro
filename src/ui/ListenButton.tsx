import { useEffect, useState } from 'react'
import { t } from '../data'
import { speak, stopSpeaking, useRussianVoice } from '../a11y/speech'
import { IconSpeaker, IconStop } from './Icons'

/** Кнопка «Послушать». Без русского голоса не показывается. */
export function ListenButton({
  text,
  auto = false,
  label,
}: {
  text: string
  auto?: boolean
  label?: string
}) {
  const hasVoice = useRussianVoice()
  const [speaking, setSpeaking] = useState(false)

  useEffect(() => {
    if (auto && hasVoice) speak(text)
    return () => stopSpeaking()
  }, [auto, hasVoice, text])

  useEffect(() => {
    if (!speaking) return
    const id = window.setInterval(() => {
      if (!window.speechSynthesis?.speaking) setSpeaking(false)
    }, 400)
    return () => window.clearInterval(id)
  }, [speaking])

  if (!hasVoice) return null
  return (
    <button
      type="button"
      className="btn"
      onClick={() => {
        if (speaking) {
          stopSpeaking()
          setSpeaking(false)
        } else {
          setSpeaking(speak(text))
        }
      }}
    >
      {speaking ? <IconStop /> : <IconSpeaker />}
      <span className="label">{speaking ? t('nav.stop') : (label ?? t('nav.listen'))}</span>
    </button>
  )
}
