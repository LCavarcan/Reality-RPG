# Reality RPG

Aplicativo que transforma a vida real em uma jornada de RPG: missões, níveis, atributos, habilidades, conquistas e recompensas. É uma PWA gratuita, funciona sem internet e guarda os dados só no aparelho.

**App:** https://lcavarcan.github.io/Reality-RPG/

- [Guia de uso e instalação](docs/guia.md)
- [Manutenção](docs/manutencao.md)
- [Planejamento e decisões](docs/planejamento.md)
- [Design system](docs/design/design-system.md)

## Desenvolver

Requer Node 24.

```sh
npm install
npm run dev                             # desenvolvimento
npm test                                # regras do jogo e dados
npx playwright install chromium webkit  # só na primeira vez
npm run build && npm run e2e            # fluxos no navegador
npm run icons                           # refaz os ícones a partir de public/favicon.svg
```

Todo push em `main` é testado e, se passar, publicado no GitHub Pages.
