// Gera os PNGs da PWA a partir de public/favicon.svg. Uso: npm run icons
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const svg = readFileSync('public/favicon.svg', 'utf8')
// O Android recorta as bordas do ícone adaptável: aqui a paisagem ganha uma margem extra.
const maskable = svg
  .replace('viewBox="0 0 512 512"', 'viewBox="-72 -72 656 656"')
  .replace('M0 0h512v512H0z', 'M-72-72h656v656H-72z')
  .replace('M0 398c', 'M-72 440L0 398c')
  .replace('v136H0z', 'l72-30V584H-72z')

const browser = await chromium.launch()
const page = await browser.newPage()
for (const [file, size, source] of [
  ['icon-192.png', 192, svg],
  ['icon-512.png', 512, svg],
  ['icon-maskable-512.png', 512, maskable],
  ['apple-touch-icon.png', 180, svg],
]) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(`<style>body{margin:0}svg{width:100vw;display:block}</style>${source}`)
  await page.screenshot({ path: `public/${file}` })
}
await browser.close()
