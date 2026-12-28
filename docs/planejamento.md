# REALITY RPG: proposta da Etapa 1

App 100% local: arquivos estáticos em hospedagem gratuita, dados só no aparelho, sem backend, login ou API. O repositório está vazio, então começamos do zero.

## Decisões de arquitetura
- **Progressão: livro-razão de eventos (recomendado).** Cada ganho de XP ou moedas vira um registro permanente, e níveis e gráficos são calculados a partir dele. Guardar só totais seria mais simples, mas perderia o histórico e dificultaria desfazer ações e sincronizar.
- **Banco: IndexedDB com Dexie.** `localStorage` é limitado demais; SQLite no navegador é mais pesado e desnecessário aqui.
- **Hospedagem: GitHub Pages (decidido)**, no repositório que já existe, `LCavarcan/Reality-RPG`. No plano grátis, ele precisa ser público: o código fica visível, seus dados não. Trocar de hospedagem depois muda o endereço e exige migrar os dados por backup.
- **Gráficos próprios** em SVG e CSS, sem biblioteca (a proposta inicial era Recharts; veja abaixo).
- **Stack:** React, TypeScript, Vite, Tailwind, React Router (hash), vite-plugin-pwa, Motion (animações), Zod (valida backups), Vitest e Playwright. Fontes e ícones vão embutidos no app.

## Módulos
- `domain/`: regras puras do jogo (XP, níveis, recorrência, conquistas), sem React e testadas isoladamente.
- `data/`: banco, migrações, repositórios e backup.
- `features/`: dashboard, personagem, missões, habilidades, conquistas, loja/inventário, estatísticas, ajustes.
- `ui/`: design system. `app/`: rotas, PWA e fila de celebrações.

## Regras do jogo (valores iniciais, em um único arquivo de balanceamento)
- **XP por dificuldade:** Fácil 10, Normal 25, Difícil 60, Épica 150, Lendária 400. **Moedas:** 5, 10, 25, 60, 150.
- **Curva:** passar do nível `n` ao seguinte custa `80 × n^1,3`. Com 100 XP por dia: nível 5 em ~11 dias, 10 em ~2 meses, 20 em ~11 meses.
- **Distribuição:** o XP vai inteiro para a personagem, é dividido entre os atributos da missão e também evolui a habilidade ligada a ela.
- **Habilidades:** as básicas já começam abertas. Cada nível geral dá 1 ponto para abrir especializações, que também exigem nível na habilidade anterior.
- **Grandes objetivos:** têm etapas, cada uma com XP próprio, e um bônus final.
- **Sem punição:** nada é perdido por falhar. A sequência pausa em dias de descanso, e o recorde fica guardado. Desfazer uma conclusão feita por engano estorna os ganhos.
- **Loja:** você define os preços. O cadastro lembra que necessidades básicas não são recompensas, e haverá sugestões sem gasto.

## Modelo de dados
- `character`: nome, aparência, título, pontos de habilidade gastos.
- `quests`: nome, descrição, categoria, tipo, dificuldade, atributos e pesos, habilidade, prazo, recorrência, etapas, status.
- `questCompletions`: missão, dia, data/hora e cópia dos valores da época. Editar a missão não altera o passado; missão + período é único, o que impede XP duplicado.
- `ledger`: tipo (ganho, estorno, gasto), XP, moedas, atributos, habilidade, origem, data/hora.
- `skills` (catálogo + criadas por você), `skillUnlocks`, `achievementUnlocks`, `rewards`, `inventoryItems` (disponível/usado), `settings`.
- Todo registro tem ID único global, data de alteração e exclusão lógica. Isso prepara uma sincronização futura por união de registros.
- Alterar a recorrência encerra a versão antiga e cria outra, para a taxa de conclusão continuar correta.

## Escopo do MVP
- **Entra:** criação da personagem, 6 atributos, habilidades básicas, os 5 tipos de missão, conclusão em 1 toque com desfazer, celebrações, ~25 conquistas (com raridades e ocultas), loja, inventário, dashboard, estatísticas essenciais (XP por período, atributos, taxa, sequência, histórico), backup, instalação e uso offline.
- **Fica para a v1.1:** especializações da árvore, comparação entre períodos, mapa de calor anual, lembretes via arquivo de calendário (.ics), títulos e molduras.
- **Fora por ora:** sincronização automática. Celular e computador terão dados separados; o backup leva de um para o outro, substituindo os dados do destino.

## Riscos
- **Perda de dados:** limpar o navegador apaga tudo. Mitigação: pedir armazenamento persistente, lembrar do backup semanalmente e guardar uma cópia antes de importar ou migrar.
- **iPhone (seu aparelho, prioridade nos testes):** o app instalado não compartilha dados com o Safari. Instale pela opção "Adicionar à Tela de Início" antes de começar a usar. O iOS também não oferece vibração confiável em apps web, então as celebrações usarão animação e som opcional.
- **Notificações:** lembrete confiável com o app fechado exige servidor. Por isso, avisos só dentro do app e, na v1.1, pelo calendário.
- **Datas:** virada do dia configurável (ex.: 3h) e testes de fuso, semana e fim de mês.
- **Atualizações:** o app avisa quando há versão nova, sem recarregar no meio do uso.

## Custo zero
- Bibliotecas open source, sem chaves, cartão ou período de teste. O uso pessoal fica muito abaixo dos limites do GitHub Pages, e publicar pelo GitHub Actions é grátis em repositório público.
- Se a hospedagem mudar as regras, os mesmos arquivos funcionam em qualquer servidor estático.

## Plano de desenvolvimento
1. **Design:** identidade visual, navegação, design system e layouts mobile. *Paro para sua aprovação.*
2. **Fundação:** projeto, banco, regras com testes, backup e PWA publicada cedo, para validar no seu iPhone.
   - Commits assinados como `LCavarcan`, configurado só neste repositório, com o e-mail noreply do GitHub para não expor o seu, já que o código é público.
3. **Ciclo central:** personagem, missões, conclusão, XP, subida de nível e dashboard. *Você já usa de verdade.*
4. **Progressão:** habilidades, conquistas, loja e inventário.
5. **Evolução:** estatísticas, acabamento, acessibilidade e desempenho.
6. **Entrega:** testes completos offline, guia de instalação e documentação de manutenção. Depois, v1.1.

Cada fase termina com testes dos fluxos no tamanho de celular, documentação em `docs/` atualizada e nenhum botão sem função.

## Decisões confirmadas
- GitHub Pages com repositório público, iPhone como aparelho principal, commits como `LCavarcan`, ritmo de níveis e divisão entre MVP e v1.1.
- Design aprovado: veja `design/design-system.md`.

## Decisões tomadas no desenvolvimento
- **Animações em CSS**, sem a biblioteca Motion: as celebrações atuais não precisam dela.
- **Grandes objetivos:** as etapas dividem 60% do XP e a última paga o restante. A soma é sempre a da dificuldade.
- **Dois atributos** dividem o XP igualmente; o primeiro escolhido é a categoria.
- **Habilidades:** cada atributo tem as básicas e aceita criadas por você, até 8 no total. Todas começam abertas e contam a partir do primeiro XP.
- **Conquistas:** 29, sendo 4 ocultas, definidas em `src/domain/achievements.ts`. Depois de ganhas, não se perdem. A exceção é desfazer a conclusão que as liberou.
- **Recompensas:** podem exigir um nível mínimo. O resgate pode ser desfeito enquanto o item não for usado, e mudar o preço não altera resgates antigos.
- **Saldo negativo:** desfazer uma missão depois de gastar as moedas dela pode deixar o saldo abaixo de zero; as próximas missões o recompõem.
- **Excluir uma missão** só a arquiva: histórico e XP continuam.
- **Navegação:** cada aba aparece quando a tela dela existe. Ajustes fica no topo do Início.
- **Sem Recharts:** os gráficos necessários são poucos e simples. Feitos no app, ficam leves, seguem o visual do jogo e funcionam por toque e teclado.
- **Taxa de conclusão:** só missões que se repetem. O dia, a semana e o mês atuais entram depois de concluídos.
- **Som** opcional, desligado por padrão e gerado no aparelho.
- **Desempenho:** medido com 7.300 conclusões (dois anos) e processador 4x mais lento. O aviso de XP aparece cerca de 0,1 s após o toque, e o app abre em cerca de 1,1 s.

## Andamento
- [x] 1. Design
- [x] 2. Fundação
- [x] 3. Ciclo central
- [x] 4. Progressão
- [x] 5. Evolução
- [x] 6. Entrega (versão 1.0.0)
- [ ] v1.1
