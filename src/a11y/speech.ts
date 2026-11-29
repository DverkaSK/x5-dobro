import { useEffect, useState, useSyncExternalStore } from 'react'

/**
 * Озвучка встроенным синтезом речи браузера (Web Speech API). Работает без интернета
 * на большинстве телефонов. Если русского голоса нет — кнопки «Послушать» не показываются.
 *
 * Одновременно звучит одна фраза. Какая кнопка сейчас говорит — общее состояние,
 * чтобы при нажатии другой кнопки первая сразу перестала показывать «Стоп».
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

let current: string | null = null
let poll: number | undefined
const listeners = new Set<() => void>()

function setCurrent(id: string | null) {
  if (current === id) return
  current = id
  window.clearInterval(poll)
  // Chrome иногда не присылает onend: проверяем сами, идёт ли ещё речь.
  if (id !== null) poll = window.setInterval(() => synth()?.speaking || setCurrent(null), 500)
  listeners.forEach((l) => l())
}

/** Какая кнопка сейчас говорит. */
export function useSpeaking(id: string): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current === id,
    () => false,
  )
}

/** Прочитать текст. id — кто говорит (для кнопки «Стоп»). */
export function speak(text: string, id = 'speech', rate = 0.9): boolean {
  const s = synth()
  const voice = getRussianVoice()
  if (!s || !voice || !text.trim()) return false
  s.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.voice = voice
  u.lang = voice.lang
  u.rate = rate
  u.onend = u.onerror = () => {
    if (current === id) setCurrent(null)
  }
  s.speak(u)
  setCurrent(id)
  return true
}

/** Замолчать. С id — только если сейчас говорит эта кнопка. */
export function stopSpeaking(id?: string): void {
  if (id !== undefined && current !== id) return
  synth()?.cancel()
  if (current !== null) setCurrent(null)
}
