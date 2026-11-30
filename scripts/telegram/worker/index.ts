/**
 * Ответы бота на «Запустить» (/start), /curator и /help — Cloudflare Worker.
 * Ничего не хранит: получает сообщение от Telegram и сразу отвечает баннером и кнопками приложения.
 * Имена, телефоны и переписку не сохраняет и никуда не передаёт.
 *
 * Развернуть (один раз, из папки scripts/telegram/worker):
 *   npx wrangler login
 *   npx wrangler secret put BOT_TOKEN        — токен бота
 *   npx wrangler secret put WEBHOOK_SECRET   — любая длинная случайная строка
 *   npx wrangler deploy
 * Потом из корня проекта:
 *   TELEGRAM_WEBHOOK_SECRET=<та же строка> npx tsx scripts/telegram/setup-bot.ts --webhook <адрес воркера>
 */
import { APP_URL, BOT_TEXTS } from '../texts'

interface Env {
  BOT_TOKEN: string
  WEBHOOK_SECRET: string
}

interface Update {
  message?: { chat: { id: number; type: string }; text?: string }
}

const app = (screen?: string) => (screen ? `${APP_URL}?screen=${screen}` : APP_URL)

/** Кнопки под сообщением: каждая открывает приложение внутри Telegram на нужном экране. */
const keyboard = {
  inline_keyboard: [
    [{ text: BOT_TEXTS.buttons.start, web_app: { url: app() } }],
    [
      { text: BOT_TEXTS.buttons.curator, web_app: { url: app('curator') } },
      { text: BOT_TEXTS.buttons.tour, web_app: { url: app('tour') } },
    ],
  ],
}

/** Запрос к Telegram. Ошибку пишем в журнал воркера (npx wrangler tail), токен в журнал не попадает. */
async function send(env: Env, method: string, body: Record<string, unknown>): Promise<boolean> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
    const json = (await res.json()) as { ok: boolean; description?: string }
    if (!json.ok) console.error(`${method}: ${json.description}`)
    return json.ok
  } catch (e) {
    console.error(`${method}: ${String(e)}`)
    return false
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // Отвечаем только Telegram: он присылает секрет, заданный при setWebhook.
    if (
      request.method !== 'POST' ||
      request.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.WEBHOOK_SECRET
    ) {
      return new Response('ok')
    }
    const update = (await request.json()) as Update
    const msg = update.message
    // Только личные чаты: в группах бот молчит.
    if (!msg || msg.chat.type !== 'private') return new Response('ok')
    const chat_id = msg.chat.id
    const command = (msg.text ?? '').split(/[\s@]/)[0]

    if (command === '/help') {
      await send(env, 'sendMessage', {
        chat_id,
        text: BOT_TEXTS.help,
        parse_mode: 'HTML',
        reply_markup: keyboard,
      })
    } else if (command === '/curator') {
      await send(env, 'sendMessage', {
        chat_id,
        text: BOT_TEXTS.curator,
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [
            [{ text: BOT_TEXTS.buttons.curator, web_app: { url: app('curator') } }],
          ],
        },
      })
    } else {
      // /start и любое другое сообщение — приветствие с баннером.
      const sent = await send(env, 'sendPhoto', {
        chat_id,
        // ?v= — Telegram кэширует картинку по адресу: после перерисовки welcome.png поднять версию.
        photo: `${APP_URL}tg/welcome.png?v=2`,
        caption: BOT_TEXTS.welcome,
        parse_mode: 'HTML',
        reply_markup: keyboard,
      })
      // Картинка не отправилась (сайт недоступен) — человек всё равно получает приветствие и кнопки.
      if (!sent)
        await send(env, 'sendMessage', {
          chat_id,
          text: BOT_TEXTS.welcome,
          parse_mode: 'HTML',
          reply_markup: keyboard,
        })
    }
    return new Response('ok')
  },
}
