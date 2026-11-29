import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { pickRussianVoice, speak } from './speech'
import { ListenButton } from '../ui/ListenButton'

const voice = (lang: string, localService = true) =>
  ({ lang, localService, name: lang }) as SpeechSynthesisVoice

function mockSynth(voices: SpeechSynthesisVoice[]) {
  const synth = {
    getVoices: () => voices,
    speak: vi.fn(),
    cancel: vi.fn(),
    speaking: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true })
  ;(globalThis as Record<string, unknown>).SpeechSynthesisUtterance = class {
    text: string
    voice: unknown
    lang = ''
    rate = 1
    constructor(text: string) {
      this.text = text
    }
  }
  return synth
}

afterEach(() => {
  // @ts-expect-error удаляем подмену
  delete window.speechSynthesis
})

describe('озвучка', () => {
  it('выбирает русский голос, предпочитая встроенный', () => {
    expect(
      pickRussianVoice([voice('en-US'), voice('ru-RU', false), voice('ru-RU')])?.localService,
    ).toBe(true)
    expect(pickRussianVoice([voice('en-US')])).toBeNull()
  })

  it('кнопка «Послушать» есть, если есть русский голос, и читает текст', () => {
    const synth = mockSynth([voice('ru-RU')])
    render(<ListenButton text="Гречка. Возьмите 1." />)
    act(() => fireEvent.click(screen.getByRole('button', { name: /Послушать/ })))
    expect(synth.speak).toHaveBeenCalledTimes(1)
    expect((synth.speak.mock.calls[0]![0] as { text: string }).text).toBe('Гречка. Возьмите 1.')
  })

  it('говорит одна кнопка: вторая перебивает первую, «Стоп» только у второй', () => {
    const synth = mockSynth([voice('ru-RU')])
    synth.speaking = true
    render(
      <>
        <ListenButton text="Первый" label="Первый" />
        <ListenButton text="Второй" label="Второй" />
      </>,
    )
    act(() => fireEvent.click(screen.getByRole('button', { name: /Первый/ })))
    expect(screen.getAllByRole('button', { name: /Остановить/ })).toHaveLength(1)
    act(() => fireEvent.click(screen.getByRole('button', { name: /Второй/ })))
    expect(screen.getAllByRole('button', { name: /Остановить/ })).toHaveLength(1)
    expect(screen.getByRole('button', { name: /Первый/ })).toBeTruthy()
    act(() => fireEvent.click(screen.getByRole('button', { name: /Остановить/ })))
    expect(screen.queryByRole('button', { name: /Остановить/ })).toBeNull()
  })

  it('без русского голоса кнопки нет, экран не ломается', () => {
    mockSynth([voice('en-US')])
    render(<ListenButton text="Гречка" />)
    expect(screen.queryByRole('button')).toBeNull()
    expect(speak('Гречка')).toBe(false)
  })

  it('без Web Speech API вообще — тоже без ошибок', () => {
    render(<ListenButton text="Гречка" />)
    expect(screen.queryByRole('button')).toBeNull()
  })
})
