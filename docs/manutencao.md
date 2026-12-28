# Manutenção

## Rotina

O app continua funcionando sem manutenção. A cada poucos meses, vale atualizar as dependências:

```sh
npm outdated          # o que tem versão nova
npm update            # atualiza dentro das faixas do package.json
npm audit --omit=dev  # segurança do que vai para o app
npm test && npm run build && npm run e2e
```

Se tudo passar, faça commit e push: a publicação é automática. Versões principais (ex.: React 19 para 20) devem ser feitas uma de cada vez, lendo as notas da biblioteca.

`npm audit` sem `--omit=dev` acusa alertas moderados em `glob` e `minimatch`, usados pelo `workbox-build` só na montagem. Eles não vão para o app. Não use `npm audit fix --force`, que instalaria uma versão antiga; espere a correção do `workbox-build`.

## Publicar

1. Aumente `version` no `package.json`. Ela aparece em Ajustes.
2. Faça push para `main`. O GitHub Actions testa e publica; se um teste falhar, a versão anterior continua no ar.
3. Quem usa o app vê "Há uma versão nova" e decide quando atualizar.

**Voltar atrás:** `git revert <commit>` e push. Não reverta uma mudança na versão do banco (veja abaixo): publique uma correção.

## Mudar o jogo

- **XP, moedas e curva de níveis:** `src/domain/balance.ts`. XP e moedas valem para as próximas conclusões. Mudar a curva recalcula os níveis de todo o histórico, e o nível exibido pode mudar.
- **Conquistas:** `src/domain/achievements.ts`. Pode acrescentar à vontade; nunca mude um `id`.
- **Habilidades básicas:** `src/domain/skills.ts`. Mesma regra para os `id`.
- **Ícones de recompensa:** `src/ui/rewardIcons.ts`. Mesma regra para as chaves.
- **Cores e fontes:** `src/index.css`, seguindo o [design system](design/design-system.md).

## Mudar os dados gravados

Os formatos ficam em `src/data/schema.ts`. Há dados reais nos aparelhos, então:

- **Campo novo:** dê um valor padrão com `.default()`, para os backups antigos continuarem válidos. Os registros já gravados não ganham o campo sozinhos: trate a ausência na leitura, como faz `getSettings`, ou preencha com uma nova versão do banco.
- **Tabela, índice ou mudança de formato:** acrescente `this.version(2)` com `upgrade()` em `src/data/db.ts`. Nunca edite uma versão já publicada.
- **Mudança incompatível no backup:** aumente `BACKUP_FORMAT` e converta os arquivos antigos em `src/data/backup.ts`.
- Acrescente o caso em `tests/e2e/resilience.spec.ts`, no teste de versões antigas.

## Estrutura

- `src/domain/`: regras puras, sem React nem banco.
- `src/data/`: banco, gravações e backup. Toda mudança que envolve mais de uma tabela é uma transação.
- `src/features/`: uma pasta por tela. `src/ui/`: peças visuais compartilhadas. `src/app/`: rotas, navegação e atualização.
- O XP e as moedas vêm sempre do livro-razão (`ledger`). Nada é apagado: desfazer acrescenta um estorno.

## Sincronização futura

Cada registro tem `id` único, `updatedAt` e `deletedAt`. Para unir dois aparelhos, basta juntar o `ledger` por `id` e, nas outras tabelas, ficar com o registro de `updatedAt` mais recente. O transporte pode ser um arquivo no iCloud Drive ou outro serviço gratuito, a decidir quando for necessário.

## Se a hospedagem mudar

`npm run build` gera a pasta `dist`, que funciona em qualquer servidor de arquivos com HTTPS. Ajuste `base` em `vite.config.ts` e a URL em `playwright.config.ts`. Como o endereço muda, **faça backup no app antigo antes** e restaure no novo.
