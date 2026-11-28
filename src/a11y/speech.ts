import { useEffect, useState } from 'react'

/**
 * Озвучка встроенным синтезом речи браузера (Web Speech API). Работает без интернета
 * на большинстве телефонов. Если русского голоса нет — кнопка «Послушать» не показывается.
 */

function synth(): SpeechSynthesis | null {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
    ? window.speechSynthesis
    : null
}

export function pickRussianVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const ru = voices.filter((v) => v.lang.toLowerCase().startsWith('ru'))
  return ru.find((v) => v.localService) ?? ru[0] ?? null
}

export function getRussianVoice(): SpeechSynthesisVoice | null {
  const s = synth()
  return s ? pickRussianVoice(s.getVoices()) : null
}

/** Есть ли русский голос. Голоса в Chrome загружаются асинхронно — слушаем voiceschanged. */
export function useRussianVoice(): boolean {
  const [has, setHas] = useState(() => getRussianVoice() !== null)
  useEffect(() => {
    const s = synth()
    if (!s) return
    const update = () => setHas(getRussianVoice() !== null)
    update()
    s.addEventListener?.('voiceschanged', update)
    return () => s.removeEventListener?.('voiceschanged', update)
  }, [])
  return has
}

export function speak(text: string): boolean {
  const s = synth()
  const voice = getRussianVoice()
  if (!s || !voice || !text.trim()) return false
  s.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.voice = voice
  u.lang = voice.lang
  u.rate = 0.9
  s.speak(u)
  return true
}

export function stopSpeaking(): void {
  synth()?.cancel()
}
