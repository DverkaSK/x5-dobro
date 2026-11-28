import { expect, test } from '@playwright/test'
import { preparePlan, startShop } from './helpers'

test('приложение не обращается к чужим серверам за весь сценарий покупки', async ({
  page,
  baseURL,
}) => {
  const foreign: string[] = []
  page.on('request', (r) => {
    const url = r.url()
    if (!url.startsWith(baseURL ?? '') && !url.startsWith('data:') && !url.startsWith('blob:'))
      foreign.push(url)
  })
  await preparePlan(page)
  await startShop(page)
  while ((await page.getByRole('button', { name: 'Взял' }).count()) > 0) {
    await page.getByRole('button', { name: 'Взял' }).click()
  }
  await page.getByRole('link', { name: 'Идём на кассу' }).click()
  await page.getByRole('button', { name: 'Покупка готова' }).click()
  await page.goto('#/curator')
  await page.goto('#/diary')
  expect(foreign).toEqual([])
  const cookies = await page.context().cookies()
  expect(cookies).toEqual([])
})
