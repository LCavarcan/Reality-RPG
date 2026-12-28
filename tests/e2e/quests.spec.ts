import { expect, test, type Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await page.getByLabel('Nome da personagem').fill('Lua')
  await page.getByRole('button', { name: 'Começar a jornada' }).click()
  await expect(page.getByRole('heading', { name: 'Lua' })).toBeVisible()
})

async function createQuest(page: Page, title: string, options: { type?: string; difficulty?: string; steps?: string[] } = {}) {
  await page.goto('./#/missoes/nova')
  await page.getByLabel('O que você vai fazer?').fill(title)
  if (options.type) await page.getByText(options.type, { exact: true }).click()
  for (const [i, step] of (options.steps ?? []).entries()) {
    await page.getByRole('button', { name: 'Adicionar etapa' }).click()
    await page.getByLabel(`Etapa ${i + 1}`, { exact: true }).fill(step)
  }
  if (options.difficulty) await page.getByText(new RegExp(`^${options.difficulty},`)).click()
  await page.getByText('Vitalidade', { exact: true }).click()
  await page.getByRole('button', { name: 'Criar missão' }).click()
  await expect(page.getByRole('heading', { name: title })).toBeVisible()
}
const tab = (page: Page, name: string) => page.getByRole('navigation').getByRole('link', { name }).click()

test('conclui com um toque, ganha XP, desfaz e mantém ao reabrir', async ({ page }) => {
  await createQuest(page, 'Caminhar')
  await tab(page, 'Início')
  await page.getByRole('button', { name: 'Concluir Caminhar' }).click()
  await expect(page.getByText('25 de 80 XP')).toBeVisible()
  await expect(page.getByText('1 de 1')).toBeVisible()
  await page.getByRole('button', { name: 'Desfazer', exact: true }).click()
  await expect(page.getByText('0 de 80 XP', { exact: true })).toBeVisible()
  await page.waitForTimeout(750)
  await page.getByRole('button', { name: 'Concluir Caminhar' }).click()
  await expect(page.getByText('25 de 80 XP')).toBeVisible()
  await page.reload()
  await expect(page.getByText('25 de 80 XP')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Desfazer Caminhar' })).toHaveAttribute('aria-pressed', 'true')
})

test('toque duplo não conclui e desfaz em seguida', async ({ page }) => {
  await createQuest(page, 'Caminhar')
  await page.getByRole('button', { name: 'Concluir Caminhar' }).dblclick()
  await tab(page, 'Início')
  await expect(page.getByText('25 de 80 XP')).toBeVisible()
})

test('sobe de nível', async ({ page }) => {
  await createQuest(page, 'Maratona', { type: 'Pontual', difficulty: 'Épica' })
  await page.getByRole('button', { name: 'Concluir Maratona' }).click()
  const dialog = page.getByRole('dialog', { name: 'Você subiu de nível' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByText('Vitalidade chegou ao nível 3')).toBeVisible()
  await dialog.getByRole('button', { name: 'Continuar jornada' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('heading', { name: 'Concluídas' })).toBeVisible()
  await tab(page, 'Início')
  await expect(page.getByLabel('Nível 2', { exact: true })).toBeVisible()
})

test('avança um grande objetivo por etapas', async ({ page }) => {
  await createQuest(page, 'Projeto', { type: 'Grande objetivo', steps: ['Rascunho', 'Entrega'] })
  await page.getByRole('button', { name: /Concluir etapa Rascunho/ }).click()
  await expect(page.getByText('+7 XP e')).toBeVisible()
  await expect(page.getByText('1 de 2')).toBeVisible()
  await page.getByText('1 de 2').click()
  await page.getByRole('button', { name: 'Entrega', exact: true }).click()
  await expect(page.getByText('+18 XP e')).toBeVisible()
  await expect(page.getByText('Objetivo concluído')).toBeVisible()
})

test('edita e exclui com opção de desfazer', async ({ page }) => {
  await createQuest(page, 'Caminhar')
  await page.getByRole('link', { name: /Caminhar/ }).click()
  await page.getByLabel('O que você vai fazer?').fill('Correr')
  await page.getByRole('button', { name: 'Salvar missão' }).click()
  await page.getByRole('link', { name: /Correr/ }).click()
  await page.getByRole('button', { name: 'Excluir missão' }).click()
  await expect(page.getByText('Nenhuma missão aqui ainda')).toBeVisible()
  await page.getByRole('button', { name: 'Desfazer', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Correr' })).toBeVisible()
})

test('explica o que falta no formulário e cabe em telas estreitas', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('./#/missoes/nova')
  await page.getByRole('button', { name: 'Criar missão' }).click()
  await expect(page.getByRole('alert')).toHaveText('Dê um nome para a missão.')
  await page.getByLabel('O que você vai fazer?').fill('M'.repeat(60))
  await page.getByRole('button', { name: 'Criar missão' }).click()
  await expect(page.getByRole('alert')).toHaveText('Escolha pelo menos um atributo.')
  await page.getByText('Social', { exact: true }).click()
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  expect(await overflow()).toBeLessThanOrEqual(0)
  await page.getByRole('button', { name: 'Criar missão' }).click()
  await expect(page.getByRole('heading', { name: 'M'.repeat(60) })).toBeVisible()
  expect(await overflow()).toBeLessThanOrEqual(0)
  await tab(page, 'Início')
  await expect(page.getByRole('heading', { name: 'Missões de hoje' })).toBeVisible()
  expect(await overflow()).toBeLessThanOrEqual(0)
})
