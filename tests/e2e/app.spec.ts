import { expect, test, type Page } from '@playwright/test'
import { GAMES, gameById, questionFor, ROUND } from '../../src/games'
import { nextProgress } from '../../src/session'

let errors: string[]
test.beforeEach(({ page }) => {
  errors = []
  page.on('pageerror', (e) => errors.push(e.message))
})
test.afterEach(() => expect(errors).toEqual([]))

/** Meydan okuma bağlantısında tohum bilindiği için doğru cevaplar motordan hesaplanır. */
async function playAll(page: Page, id: string, seed: string, wrong: number[] = []) {
  let progress = { level: 3, streak: 0 }
  for (let i = 0; i < ROUND; i++) {
    const q = questionFor(gameById(id)!, seed, i, progress.level)
    await expect(page.locator('.bar')).toContainText(`${i + 1} / ${ROUND}`)
    if (q.stage.type === 'file') for (const _ of q.stage.steps) await page.getByRole('button', { name: 'Sonraki' }).click()
    const miss = wrong.includes(i)
    const ids = miss ? [q.options.find((o) => !q.answer.includes(o.id))!.id] : q.answer
    for (const o of ids) await page.locator(`[data-option="${o}"]`).click()
    if (q.kind !== 'single') await page.getByRole('button', { name: 'Tamam' }).click()
    await expect(page.getByRole('status')).toContainText(miss ? 'Olmadı' : 'Doğru')
    if (miss) await page.getByRole('button', { name: 'Devam' }).click()
    progress = nextProgress(progress, !miss)
  }
}

for (const game of GAMES) {
  test(`${game.name}: baştan sona oynanır`, async ({ page }) => {
    await page.goto(`/#/meydan/${game.id}/test1/sakin/5000`)
    await page.getByRole('button', { name: 'Başla' }).click()
    await playAll(page, game.id, 'test1', [4])
    await expect(page.getByText(`9 / ${ROUND}`)).toBeVisible()
    await page.getByRole('button', { name: 'Sen de meydan oku' }).click()
    const link = await page.getByLabel('Meydan okuma bağlantısı').inputValue()
    expect(link).toContain(`#/meydan/${game.id}/test1/sakin/`)
    await page.getByRole('button', { name: 'Oyunlara dön' }).click()
    await expect(page.getByText('1 oyun, 1 kıvrım.')).toBeVisible()
    await page.reload()
    await expect(page.getByText('1 oyun, 1 kıvrım.')).toBeVisible()
  })
}

test('süre dolunca yanlış sayılır ve açıklama bekler', async ({ page }) => {
  await page.clock.install()
  await page.goto('/#/meydan/makas/test1/sureli/100')
  await page.getByRole('button', { name: 'Başla' }).click()
  await expect(page.locator('.timer')).toBeVisible()
  await page.clock.runFor(6000)
  await expect(page.getByRole('status')).toContainText('Olmadı')
  await page.getByRole('button', { name: 'Devam' }).click()
  await expect(page.locator('.bar')).toContainText('2 / 10')
})

test('klavye: ok tuşlarıyla cevaplanır', async ({ page }) => {
  await page.goto('/#/meydan/makas/test1/sakin/100')
  await page.getByRole('button', { name: 'Başla' }).click()
  const q = questionFor(gameById('makas')!, 'test1', 0, 3)
  await page.keyboard.press(q.answer[0] === 'sol' ? 'ArrowLeft' : 'ArrowRight')
  await expect(page.locator('.bar')).toContainText('2 / 10')
})

test('alıştırma puan kaydetmez', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Kat Planı oyna' }).click()
  await page.getByRole('button', { name: 'Önce alıştırma yap' }).click()
  await page.locator('[data-option="0"]').click()
  await page.getByRole('button', { name: 'Alıştırmayı bitir' }).click()
  await page.getByRole('button', { name: 'Oyunlara dön' }).click()
  await expect(page.getByText('İlkini sen at.')).toBeVisible()
})

test('üçlüden çıkarma, değiştirme ve sakin mod kalıcıdır', async ({ page }) => {
  await page.goto('/')
  const first = await page.locator('.tile strong').first().innerText()
  await page.getByLabel(`${first} üçlüde çıksın`).uncheck()
  await expect(page.locator('.three')).not.toContainText(first)
  const second = await page.locator('.tile strong').first().innerText()
  await page.getByRole('button', { name: `${second} yerine başka oyun` }).click()
  await expect(page.locator('.three')).not.toContainText(second)
  await page.getByLabel(/^Sakin mod/).check()
  await page.reload()
  await expect(page.getByLabel(/^Sakin mod/)).toBeChecked()
  await expect(page.locator('.three')).not.toContainText(first)
})

test('yedek yüklenir, yabancı dosya ve bozuk bağlantı çökertmez', async ({ page }) => {
  await page.goto('/#/meydan/yok')
  await expect(page.getByRole('alert')).toContainText('bozuk')
  const upload = (name: string, body: string) =>
    page.getByLabel('Yedek dosyası').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(body) })
  await upload('x.json', '{"a":1}')
  await expect(page.getByText('Bu dosya bir Kıvrım yedeği değil.')).toBeVisible()
  const s = { game: 'plan', at: '2026-12-20T10:00:00Z', score: 900, correct: 7, total: 10, ms: 2000, level: 4, last: 4, calm: false }
  await upload('y.json', JSON.stringify({ sessions: [s, s, { game: '<b>' }] }))
  await expect(page.getByText('2 oyun geri yüklendi.')).toBeVisible()
  await page.getByRole('button', { name: 'Kayıtları sil' }).click()
  await page.getByRole('button', { name: 'Evet, hepsini sil' }).click()
  await expect(page.getByText('İlkini sen at.')).toBeVisible()
})
