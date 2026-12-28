import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await page.getByLabel('Nome da personagem').fill('Lua')
  await page.getByRole('button', { name: 'Começar a jornada' }).click()
  await expect(page.getByRole('heading', { name: 'Lua' })).toBeVisible()
})

async function win(page: Page, title: string, attribute: string) {
  await page.goto('./#/missoes/nova')
  await page.getByLabel('O que você vai fazer?').fill(title)
  await page.getByText(attribute, { exact: true }).click()
  await page.getByRole('button', { name: 'Criar missão' }).click()
  await page.getByRole('button', { name: `Concluir ${title}` }).click()
  await expect(page.getByText('+25 XP e')).toBeVisible()
}

test('mostra a evolução e lê os gráficos pelo teclado', async ({ page }) => {
  await page.goto('./#/cronicas')
  await expect(page.getByText('Sua história começa na primeira missão')).toBeVisible()
  await win(page, 'Ler', 'Inteligência')
  await win(page, 'Correr', 'Vitalidade')
  await page.goto('./#/cronicas')
  const chart = page.getByRole('slider', { name: 'XP por período' })
  for (const range of ['30 dias', '13 semanas', '12 meses', '7 dias']) {
    await page.getByRole('button', { name: range }).click()
    await expect(chart).toHaveAttribute('aria-valuetext', /50 XP$/)
  }
  await chart.press('ArrowLeft')
  await expect(chart).toHaveAttribute('aria-valuetext', /: 0 XP$/)
  await page.getByText('Ver números em tabela').click()
  await expect(page.getByRole('row', { name: 'Hoje 50 2 1' })).toBeVisible()
})

test('o histórico registra e filtra', async ({ page }) => {
  await win(page, 'Ler', 'Inteligência')
  await page.goto('./#/cronicas?aba=historico')
  await expect(page.getByRole('heading', { name: 'Hoje' })).toBeVisible()
  await expect(page.getByRole('listitem')).toHaveCount(2)
  await page.getByRole('button', { name: 'Conquistas' }).click()
  await expect(page.getByRole('listitem')).toHaveCount(1)
  await expect(page.getByRole('listitem')).toContainText('Primeiro passo')
  await page.getByRole('button', { name: 'Resgates' }).click()
  await expect(page.getByText('Nada por aqui ainda.')).toBeVisible()
})

const SCREENS = [
  ['', 'missoes', 'missoes/nova', 'ajustes'],
  ['personagem', 'personagem?aba=habilidades', 'personagem?aba=conquistas', 'cronicas'],
  ['cronicas?aba=historico', 'mercado', 'mercado/nova'],
]
for (const routes of SCREENS) {
  test(`acessibilidade e largura: ${routes.map((r) => r || 'início').join(', ')}`, async ({ page }) => {
    test.slow() // a auditoria demora no WebKit
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await win(page, 'Ler', 'Inteligência')
    await page.setViewportSize({ width: 360, height: 740 })
    for (const route of routes) {
      await page.goto(`./#/${route}`)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), route).toBeLessThanOrEqual(0)
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
      expect.soft(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => `${n.target} ${n.any[0]?.message ?? ''}`).join(' | ')}`), route).toEqual([])
    }
  })
}

test('liga o som nos ajustes sem atrapalhar a conclusão', async ({ page }) => {
  await page.goto('./#/ajustes')
  await page.getByRole('checkbox', { name: 'Som', exact: true }).click()
  await expect(page.getByText('Som ligado.')).toBeVisible()
  await win(page, 'Ler', 'Inteligência')
  await page.goto('./#/ajustes')
  await expect(page.getByRole('checkbox', { name: 'Som', exact: true })).toBeChecked()
})
