import { expect, test, type Page } from '@playwright/test'
import { GAMES } from '../../src/games'

const shot = (page: Page, name: string, fullPage = false) => page.screenshot({ path: `docs/${name}.png`, animations: 'disabled', fullPage })
const sample = {
  calm: false, hidden: ['tabela'],
  sessions: Array.from({ length: 31 }, (_, i) => ({
    game: GAMES[(i * 5) % 6].id, at: new Date(Date.UTC(2026, 11, 1 + (i % 22), 10)).toISOString(), score: 1500 + i * 40,
    correct: 4 + ((i * 5) % 7), total: 10, ms: 2400, level: Math.min(10, 2 + Math.floor(i / 5) + (i % 3)), last: Math.min(10, 2 + Math.floor(i / 5)), calm: false,
  })),
}

test('ana sayfa görüntüleri', async ({ page }) => {
  await page.goto('/')
  await shot(page, 'ilk-acilis')
  await page.evaluate((d) => localStorage.setItem('kivrim', JSON.stringify(d)), sample)
  await page.reload()
  await shot(page, 'ana-sayfa', true)
  await page.emulateMedia({ colorScheme: 'dark' })
  await shot(page, 'koyu-tema')
  await page.emulateMedia({ colorScheme: 'light' })
  await page.setViewportSize({ width: 375, height: 812 })
  await shot(page, 'mobil', true)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
})

test('sonuç görüntüsü', async ({ page }) => {
  await page.goto('/#/meydan/makas/gorsel5/sakin/4200')
  await page.getByRole('button', { name: 'Başla' }).click()
  for (let i = 0; i < 10; i++) {
    await expect(page.locator('.bar')).toContainText(`${i + 1} / 10`)
    await page.keyboard.press('ArrowLeft')
    const more = page.getByRole('button', { name: 'Devam' })
    await expect(page.getByRole('status')).not.toBeEmpty()
    if (await more.isVisible()) await more.click()
  }
  await expect(page.getByRole('heading', { name: /puan/ })).toBeVisible()
  await shot(page, 'sonuc')
})

test('oyun görüntüleri', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 720 })
  for (const g of GAMES) {
    await page.goto('about:blank')
    await page.goto(`/#/meydan/${g.id}/gorsel5/sakin/100`)
    await page.getByRole('button', { name: 'Başla' }).click()
    await page.mouse.move(0, 0)
    await shot(page, `oyun-${g.id}`)
  }
  await page.goto('about:blank')
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/#/meydan/file/gorsel5/sakin/100')
  await page.getByRole('button', { name: 'Başla' }).click()
  while (await page.getByRole('button', { name: 'Sonraki' }).isVisible()) await page.getByRole('button', { name: 'Sonraki' }).click()
  await shot(page, 'mobil-file')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
})
