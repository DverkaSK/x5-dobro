/**
 * Оформление Telegram-бота через Bot API: описание (окно «Что умеет этот бот?»), короткое описание,
 * команды, кнопка «Открыть» внизу чата. Повторный запуск ничего не ломает.
 *
 *   npx tsx scripts/telegram/setup-bot.ts            — тексты и команды
 *   npx tsx scripts/telegram/setup-bot.ts --menu     — плюс кнопка «Открыть» (когда сайт опубликован)
 *   npx tsx scripts/telegram/setup-bot.ts --webhook https://…workers.dev  — ответы на «Запустить»
 *
 * Токен — из переменной TELEGRAM_BOT_TOKEN или файла .env.local (он в .gitignore). Токен не печатается.
 * Аватарку и картинку к описанию Bot API не меняет — их загружают в @BotFather: /setuserpic и
 * /setdescriptionpic (файлы public/tg/avatar.png и public/tg/banner-640.png).
 */
import { existsSync, readFileSync } from 'node:fs'
import { BOT_TEXTS, APP_URL } from './texts'

function token(): string {
  const fromEnv = process.env.TELEGRAM_BOT_TOKEN
  if (fromEnv) return fromEnv.trim()
  if (existsSync('.env.local')) {
    const m = /^TELEGRAM_BOT_TOKEN=\s*(\S+)/m.exec(readFileSync('.env.local', 'utf8'))
    if (m) return m[1]!
  }
  throw new Error('Нет токена: добавьте TELEGRAM_BOT_TOKEN=… в файл .env.local')
}

const TOKEN = token()

async function call(method: string, body: Record<string, unknown>) {
  const res = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  const json = (await res.json()) as { ok: boolean; description?: string }
  console.log(`${json.ok ? '✓' : '✗'} ${method}${json.ok ? '' : `: ${json.description}`}`)
  if (!json.ok) process.exitCode = 1
}

const args = process.argv.slice(2)

// Тексты — для всех языков интерфейса и отдельно для русского.
for (const lang of [undefined, 'ru']) {
  const language_code = lang ? { language_code: lang } : {}
  await call('setMyDescription', { description: BOT_TEXTS.description, ...language_code })
  await call('setMyShortDescription', {
    short_description: BOT_TEXTS.shortDescription,
    ...language_code,
  })
  await call('setMyCommands', { commands: BOT_TEXTS.commands, ...language_code })
}

if (args.includes('--menu')) {
  await call('setChatMenuButton', {
    menu_button: { type: 'web_app', text: BOT_TEXTS.menuButton, web_app: { url: APP_URL } },
  })
}

const hook = args.indexOf('--webhook')
if (hook >= 0) {
  const url = args[hook + 1]
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET
  if (!url || !secret) throw new Error('Нужны адрес воркера и TELEGRAM_WEBHOOK_SECRET')
  await call('setWebhook', {
    url,
    secret_token: secret,
    allowed_updates: ['message'],
    drop_pending_updates: true,
  })
}
