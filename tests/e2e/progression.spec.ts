import { expect, test, type Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await page.getByLabel('Nome da personagem').fill('Lua')
  await page.getByRole('button', { name: 'Começar a jornada' }).click()
  await expect(page.getByRole('heading', { name: 'Lua' })).toBeVisible()
})

async function win(page: Page, title: string, difficulty = 'Normal', skill?: string) {
  await page.goto('./#/missoes/nova')
  await page.getByLabel('O que você vai fazer?').fill(title)
  await page.getByText('Pontual', { exact: true }).click()
  await page.getByText(new RegExp(`^${difficulty},`)).click()
  await page.getByText('Inteligência', { exact: true }).click()
  if (skill) await page.getByLabel('Habilidade (opcional)').selectOption(skill)
  await page.getByRole('button', { name: 'Criar missão' }).click()
  await page.getByRole('button', { name: `Concluir ${title}` }).click()
}
const banner = (page: Page) => page.getByRole('button', { name: /desbloqueada/ })

test('desbloqueia a conquista, mostra na galeria e retira ao desfazer', async ({ page }) => {
  await win(page, 'Ler')
  await expect(banner(page)).toContainText('Primeiro passo')
  await banner(page).click()
  await expect(page.getByText('1 de 29 desbloqueadas')).toBeVisible()
  await page.goto('./#/missoes?tipo=single')
  await page.getByRole('button', { name: 'Desfazer Ler' }).click()
  await page.goto('./#/personagem?aba=conquistas')
  await expect(page.getByText('0 de 29 desbloqueadas')).toBeVisible()
  await expect(page.getByText('???')).toHaveCount(4)
})

test('mostra a conquista só depois da tela de nível', async ({ page }) => {
  await win(page, 'Maratona de estudo', 'Épica')
  const dialog = page.getByRole('dialog', { name: 'Você subiu de nível' })
  await expect(dialog).toBeVisible()
  await page.waitForTimeout(1200)
  await expect(banner(page)).toHaveCount(0)
  await dialog.getByRole('button', { name: 'Continuar jornada' }).click()
  await expect(banner(page)).toContainText('Grande feito e mais 1')
})

test('cria uma habilidade, evolui com uma missão e exclui', async ({ page }) => {
  await page.goto('./#/personagem?aba=habilidades')
  await page.getByLabel('Nova habilidade de Inteligência').fill('leitura')
  await page.getByRole('button', { name: 'Criar habilidade' }).click()
  await expect(page.getByRole('alert')).toHaveText('Essa habilidade já existe aqui.')
  await page.getByLabel('Nova habilidade de Inteligência').fill('Xadrez')
  await page.getByRole('button', { name: 'Criar habilidade' }).click()
  await expect(page.getByRole('heading', { name: 'Xadrez' })).toBeVisible()
  await win(page, 'Jogar uma partida', 'Normal', 'Xadrez')
  await page.goto('./#/personagem?aba=habilidades')
  await page.getByRole('button', { name: 'Xadrez, nível 2' }).click()
  await expect(page.getByText('5 de 49 XP para o próximo nível')).toBeVisible()
  await page.getByRole('button', { name: 'Excluir habilidade' }).click()
  await expect(page.getByRole('button', { name: /Xadrez/ })).toHaveCount(0)
})

test('compra, desfaz, usa e registra uma recompensa', async ({ page }) => {
  await win(page, 'Estudar', 'Difícil')
  await page.goto('./#/mercado/nova')
  await page.getByLabel('O que você quer se dar?').fill('Cinema')
  await page.getByLabel('Preço em moedas').fill('20')
  await expect(page.getByText('Cerca de 2 missões normais.')).toBeVisible()
  await page.getByRole('button', { name: 'Criar recompensa' }).click()
  const buy = page.getByRole('button', { name: 'Resgatar Cinema por 20 moedas' })
  await buy.click()
  await expect(page.getByText('Custa 20 moedas. Você fica com 5.')).toBeVisible()
  await page.getByRole('button', { name: 'Resgatar', exact: true }).click()
  await expect(buy).toBeDisabled()
  await page.getByRole('button', { name: 'Desfazer', exact: true }).click()
  await expect(buy).toBeEnabled()
  await buy.click()
  await page.getByRole('button', { name: 'Resgatar', exact: true }).click()
  await page.getByRole('button', { name: 'Inventário' }).click()
  await page.getByRole('button', { name: 'Usar Cinema' }).click()
  await expect(page.getByText('Inventário vazio')).toBeVisible()
  await page.getByRole('button', { name: 'Resgates' }).click()
  await expect(page.getByText(/usado em/)).toBeVisible()
})

test('recompensa trancada por nível', async ({ page }) => {
  await win(page, 'Estudar', 'Difícil')
  await page.goto('./#/mercado/nova')
  await page.getByLabel('O que você quer se dar?').fill('Viagem')
  await page.getByLabel('Preço em moedas').fill('5')
  await page.getByLabel('Nível mínimo').fill('3')
  await page.getByRole('button', { name: 'Criar recompensa' }).click()
  await expect(page.getByText('Desbloqueia no nível 3')).toBeVisible()
  await expect(page.getByRole('button', { name: /Resgatar Viagem/ })).toBeDisabled()
})

test('as telas novas cabem em 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('./#/mercado')
  await page.getByRole('button', { name: 'Adicionar Tarde sem planos' }).click()
  for (const route of ['mercado', 'mercado/nova', 'personagem', 'personagem?aba=habilidades', 'personagem?aba=conquistas', '']) {
    await page.goto(`./#/${route}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), route).toBeLessThanOrEqual(0)
  }
})
