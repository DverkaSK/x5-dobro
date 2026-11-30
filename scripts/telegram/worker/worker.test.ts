import { afterEach, describe, expect, it, vi } from 'vitest'
import worker from './index'

const env = { BOT_TOKEN: 'TEST', WEBHOOK_SECRET: 's3cret' }
const update = (text: string, type = 'private') =>
  new Request('https://bot.example/', {
    method: 'POST',
    headers: { 'X-Telegram-Bot-Api-Secret-Token': 's3cret' },
    body: JSON.stringify({ message: { chat: { id: 42, type }, text } }),
  })

afterEach(() => vi.unstubAllGlobals())

function mockTelegram(fail: string[] = []) {
  const sent: { method: string; body: Record<string, unknown> }[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit) => {
      sent.push({ method: url.split('/').pop()!, body: JSON.parse(String(init.body)) })
      const method = url.split('/').pop()!
      return new Response(
        JSON.stringify({ ok: !fail.includes(method), description: 'Bad Request' }),
      )
    }),
  )
  return sent
}

describe('бот: ответы на «Запустить», /curator, /help', () => {
  it('/start — баннер, приветствие и кнопки, которые открывают приложение', async () => {
    const sent = mockTelegram()
    await worker.fetch(update('/start'), env)
    expect(sent).toHaveLength(1)
    expect(sent[0]!.method).toBe('sendPhoto')
    expect(sent[0]!.body.photo).toBe('https://dverkask.github.io/x5-dobro/tg/welcome.png?v=2')
    const kb = JSON.stringify(sent[0]!.body.reply_markup)
    expect(kb).toContain('"web_app":{"url":"https://dverkask.github.io/x5-dobro/"}')
    expect(kb).toContain('?screen=curator')
    expect(kb).toContain('?screen=tour')
  })

  it('/help и /curator — свои ответы', async () => {
    const sent = mockTelegram()
    await worker.fetch(update('/help'), env)
    await worker.fetch(update('/curator@yasnaya_pokupka_bot'), env)
    expect(sent.map((s) => s.method)).toEqual(['sendMessage', 'sendMessage'])
    expect(String(sent[0]!.body.text)).toContain('Как пользоваться')
    expect(String(sent[1]!.body.text)).toContain('Для куратора')
  })

  it('без секрета Telegram и в группах — молчит', async () => {
    const sent = mockTelegram()
    await worker.fetch(new Request('https://bot.example/', { method: 'POST', body: '{}' }), env)
    await worker.fetch(update('/start', 'group'), env)
    expect(sent).toHaveLength(0)
  })

  it('картинка не отправилась — приветствие с кнопками приходит текстом', async () => {
    const sent = mockTelegram(['sendPhoto'])
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await worker.fetch(update('/start'), env)
    expect(sent.map((s) => s.method)).toEqual(['sendPhoto', 'sendMessage'])
    expect(String(sent[1]!.body.text)).toContain('Здравствуйте')
    expect(JSON.stringify(sent[1]!.body.reply_markup)).toContain('web_app')
  })
})
