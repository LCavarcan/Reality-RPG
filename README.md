# Reality RPG

Aplicativo que transforma a vida real em uma jornada de RPG. É uma PWA gratuita, funciona sem internet e guarda os dados só no aparelho.

**App:** https://lcavarcan.github.io/Reality-RPG/

- [Planejamento e arquitetura](docs/planejamento.md)
- [Design system](docs/design/design-system.md)

## Instalar no iPhone

1. Abra o endereço acima no **Safari**.
2. Toque em **Compartilhar** e em **Adicionar à Tela de Início**.
3. Abra pelo ícone e só então crie a personagem: o app instalado guarda os dados separados do Safari.

## Cuidar dos dados

- Faça backup em **Ajustes > Fazer backup** e guarde o arquivo no iCloud ou no Arquivos.
- Apagar o app da tela de início apaga os dados.
- Para levar os dados a outro aparelho, restaure o arquivo nele. A restauração substitui tudo, mas guarda uma cópia do que havia antes.

## Desenvolver

Requer Node 24.

```sh
npm install
npm run dev                             # desenvolvimento
npm test                                # regras do jogo e backup
npx playwright install chromium webkit  # só na primeira vez
npm run build && npm run e2e            # fluxos no navegador
npm run icons                           # refaz os ícones a partir de public/favicon.svg
```

## Publicar

Todo push em `main` roda os testes e, se passarem, publica no GitHub Pages. No repositório, **Settings > Pages > Source** precisa estar em **GitHub Actions**. Quem já tem o app instalado recebe um aviso de versão nova.

## Manter

- O ritmo do jogo (XP, moedas, curva de níveis) fica em `src/domain/balance.ts`.
- Os dados gravados são definidos em `src/data/schema.ts`. Para mudar a estrutura de um banco já publicado, acrescente uma nova versão em `src/data/db.ts`, aumente `BACKUP_FORMAT` e converta os backups antigos em `src/data/backup.ts`.
- Se o repositório mudar de nome, ajuste `base` em `vite.config.ts` e a URL em `playwright.config.ts`. O endereço muda, então faça backup antes.
