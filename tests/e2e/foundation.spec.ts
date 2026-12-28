import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'

async function createCharacter(page: Page, name = 'Lua') {
  await page.goto('./')
  await page.getByLabel('Nome da personagem').fill(name)
  await page.getByText('Crepúsculo').click()
  await page.getByRole('button', { name: 'Começar a jornada' }).click()
  await expect(page.getByRole('heading', { name })).toBeVisible()
}

test('cria a personagem e mantém os dados ao reabrir', async ({ page }) => {
  await createCharacter(page)
  await expect(page.getByText('0 de 80 XP')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Lua' })).toBeVisible()
})

test('exige um nome', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'Começar a jornada' }).click()
  await expect(page.getByRole('alert')).toHaveText('Escolha um nome para continuar.')
})

test('nenhuma tela passa da largura do celular', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  await page.goto('./')
  await expect(page.getByLabel('Nome da personagem')).toBeVisible()
  expect(await overflow()).toBeLessThanOrEqual(0)
  await createCharacter(page, 'WWWWWWWWWWWWWWWWWWWWWWWW')
  expect(await overflow()).toBeLessThanOrEqual(0)
  await page.getByRole('link', { name: 'Ajustes' }).click()
  await expect(page.getByRole('heading', { name: 'Backup' })).toBeVisible()
  expect(await overflow()).toBeLessThanOrEqual(0)
})

test('recusa um arquivo que não é backup', async ({ page }) => {
  await createCharacter(page)
  await page.getByRole('link', { name: 'Ajustes' }).click()
  await page.getByLabel('Arquivo de backup').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await expect(page.getByRole('alert')).toHaveText('Este arquivo não é um backup do Reality RPG.')
})

test('faz backup, muda, restaura e volta à cópia anterior', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'No iPhone o backup abre a folha de compartilhamento.')
  await createCharacter(page)
  await page.getByRole('link', { name: 'Ajustes' }).click()
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Fazer backup' }).click()
  const content = await readFile(await (await downloading).path())
  await expect(page.getByText('Backup criado.')).toBeVisible()

  await page.getByLabel('Nome da personagem').fill('Sol')
  await page.getByRole('button', { name: 'Salvar personagem' }).click()
  await expect(page.getByText('Personagem salva.')).toBeVisible()

  await page.getByLabel('Arquivo de backup').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: content })
  await page.getByRole('button', { name: 'Substituir' }).click()
  await expect(page.getByLabel('Nome da personagem')).toHaveValue('Lua')
  await page.getByRole('button', { name: /Voltar à cópia/ }).click()
  await expect(page.getByLabel('Nome da personagem')).toHaveValue('Sol')
})

test('abre sem internet', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'O Playwright não simula service worker offline no WebKit.')
  await createCharacter(page)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Lua' })).toBeVisible()
  expect(await page.evaluate(() => document.fonts.check('700 20px Grenze'))).toBe(true)
})
