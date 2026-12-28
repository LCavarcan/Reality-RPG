import { createServer, type Server } from 'node:http'
import { readFile } from 'node:fs/promises'
import type { AddressInfo } from 'node:net'
import { extname } from 'node:path'
import { expect, test, type Page } from '@playwright/test'

test.skip(({ browserName }) => browserName === 'webkit', 'Depende de service worker e download, que o WebKit do Playwright não simula.')

async function start(page: Page, url = './') {
  await page.goto(url)
  await page.getByLabel('Nome da personagem').fill('Lua')
  await page.getByRole('button', { name: 'Começar a jornada' }).click()
  await expect(page.getByRole('heading', { name: 'Lua' })).toBeVisible()
}
const waitForWorker = async (page: Page) => {
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
}
/** Grava direto no banco, como se fosse outra versão do app. */
const put = (page: Page, table: string, row: object) =>
  page.evaluate(([name, value]) => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open('reality-rpg')
    open.onsuccess = () => {
      const tx = open.result.transaction(name as string, 'readwrite')
      tx.objectStore(name as string).put(value)
      tx.oncomplete = () => { open.result.close(); resolve() }
      tx.onerror = () => reject(tx.error)
    }
  }), [table, row] as const)

test('usa o app inteiro sem internet, até telas nunca abertas antes', async ({ page, context }) => {
  await start(page)
  await waitForWorker(page)
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('link', { name: 'Criar missão' }).click()
  await page.getByLabel('O que você vai fazer?').fill('Ler')
  await page.getByText('Inteligência', { exact: true }).click()
  await page.getByRole('button', { name: 'Criar missão' }).click()
  await page.getByRole('button', { name: 'Concluir Ler' }).click()
  await expect(page.getByText('+25 XP e')).toBeVisible()
  for (const [route, text] of [['personagem', 'Cada missão divide o XP'], ['mercado', 'Monte sua loja'], ['mercado/nova', 'Nova recompensa'], ['cronicas', 'Evolução de nível'], ['ajustes', 'Virada do dia']] as const) {
    await page.goto(`./#/${route}`)
    await expect(page.getByText(text)).toBeVisible()
  }
  await page.goto('./#/')
  await page.reload()
  await expect(page.getByText('25 de 80 XP')).toBeVisible()
})

test('atualiza só quando a pessoa aceita e mantém os dados', async ({ page }) => {
  let updated = false
  const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }
  const server: Server = createServer(async (request, response) => {
    const path = new URL(request.url!, 'http://x').pathname.replace('/Reality-RPG/', '') || 'index.html'
    try {
      let body: Buffer | string = await readFile(`dist/${path}`)
      if (updated && path === 'index.html') body = body.toString().replace('<title>Reality RPG', '<title>Versão 2')
      if (updated && path === 'sw.js') {
        const next = body.toString().replace(/(url:"index\.html",revision:")[^"]+/, '$1nova').replace(/(revision:")[^"]+(",url:"index\.html")/, '$1nova$2')
        if (next === body.toString()) throw new Error('sw.js mudou de formato: ajuste este teste')
        body = next
      }
      response.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body)
    } catch {
      response.writeHead(404).end()
    }
  })
  await new Promise<void>((resolve) => server.listen(0, resolve))
  try {
    await start(page, `http://localhost:${(server.address() as AddressInfo).port}/Reality-RPG/`)
    await waitForWorker(page)
    updated = true
    await page.reload()
    await expect(page.getByText('Há uma versão nova.')).toBeVisible()
    await expect(page).toHaveTitle('Reality RPG')
    await page.getByRole('button', { name: 'Atualizar' }).click()
    await expect(page).toHaveTitle('Versão 2')
    await expect(page.getByRole('heading', { name: 'Lua' })).toBeVisible()
  } finally {
    server.closeAllConnections()
    server.close()
  }
})

test('abre dados e backups de versões antigas do app', async ({ page }) => {
  await start(page)
  await put(page, 'settings', { id: 'main', dayStartHour: 5, restWeekdays: [0], lastBackupAt: null, updatedAt: 1, deletedAt: null })
  await page.goto('./#/ajustes')
  await page.reload()
  await expect(page.getByRole('checkbox', { name: 'Som', exact: true })).not.toBeChecked()
  await expect(page.getByRole('combobox')).toHaveValue('5')
  const empty = { quests: [], questCompletions: [], ledger: [], skills: [], skillUnlocks: [], achievementUnlocks: [], rewards: [], inventoryItems: [] }
  const old = {
    app: 'reality-rpg', format: 1, exportedAt: 1, data: {
      ...empty,
      character: [{ id: 'main', name: 'Antiga', cape: 'moss', createdAt: 1, updatedAt: 1, deletedAt: null }],
      settings: [{ id: 'main', dayStartHour: 2, restWeekdays: [], lastBackupAt: null, updatedAt: 1, deletedAt: null }],
    },
  }
  await page.getByLabel('Arquivo de backup').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(old)) })
  await page.getByRole('button', { name: 'Substituir' }).click()
  await expect(page.getByLabel('Nome da personagem')).toHaveValue('Antiga')
  await expect(page.getByRole('combobox')).toHaveValue('2')
})

test('se uma tela quebrar, ainda dá para salvar os dados', async ({ page }) => {
  await start(page)
  await put(page, 'quests', { id: 'x', title: 'Danificada', deletedAt: null, status: 'active', endDay: null })
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Algo saiu do caminho' })).toBeVisible()
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Fazer backup' }).click()
  const backup = JSON.parse(await readFile(await (await downloading).path(), 'utf8'))
  expect(backup.data.character[0].name).toBe('Lua')
})
