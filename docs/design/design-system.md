# Design do Reality RPG

Referência visual: [`prototipo.html`](prototipo.html). O protótipo usa dados de exemplo e não salva nada; o código dele não vai para o app.

## Conceito

A personagem viaja por uma terra ao entardecer, rumo a uma torre. A torre cresce no horizonte a cada nível, e cada 10 níveis abrem um novo capítulo. O progresso aparece na cena, não só nos números.

## Navegação

Cinco abas fixas embaixo no celular e em coluna à esquerda a partir de 768 px.

- **Início:** cena, nível, XP, missões de hoje, semana, atributos, próximos desbloqueios, conquistas recentes. O botão no topo direito abre Ajustes (no protótipo, o guia de estilo).
- **Missões:** filtro pelos cinco tipos e botão Criar.
- **Personagem:** Atributos, Habilidades, Conquistas.
- **Mercado:** Loja, Inventário, Resgates.
- **Crônicas:** Evolução, Histórico.

## Cores

- Noite `#18111b` (fundo), Painel `#241a27`, Relevo `#322536`, Linha `#4a3a4e`.
- Texto `#f6ecdf`; texto secundário `#c9b9bd`.
- Osso `#f3e2c7`: ação principal e item selecionado, com texto `#2a1520`.
- Brasa `#ff7a5c`: só XP e conclusão.
- Ouro `#e9b949`: moedas (e raridade Lendária).
- Atributos: Inteligência `#5b8def`, Vitalidade `#3f9f5f`, Disciplina `#9a7bf0`, Criatividade `#d9588f`, Social `#bd8420`, Independência `#1f9fb0`.

A paleta dos atributos passou no validador de daltonismo e contraste sobre o Painel. Mesmo assim, a cor nunca aparece sem ícone ou nome.

## Tipografia

- **Grenze** (600, 700): títulos, número do nível, grandes números.
- **Alegreya Sans** (400 a 800): todo o resto, inclusive valores que precisam ser comparados.
- Corpo 17 px, apoio 15 px, mínimo 13 px. No app, as duas fontes (licença OFL) vão embutidas para funcionar offline.

## Formas e componentes

- **Canto chanfrado** de 12 px em cards e botões; **losango** para concluir missões, habilidades e moedas; **hexágono** para conquistas.
- **Barra de XP** em 10 segmentos; barras finas para o restante.
- **Dificuldade** em 5 losangos.
- **Ícones** de linha, 24 × 24, traço 1,8 (Lucide no app).
- Área de toque mínima de 44 px.

## Momentos

- **Concluir missão:** 1 toque; o selo acende, o XP sobe do botão, a barra avança e um aviso oferece Desfazer por 6 s. Som opcional, ligado em Ajustes.
- **Subir de nível:** tela cheia, com o novo nível e o que mudou.
- **Conquista:** aviso que não interrompe.
- As celebrações entram em fila, para nunca se sobreporem.
- Com "Reduzir movimento" ligado no iPhone, as animações são desativadas.

## Tom

Frases curtas, em português e sem culpa. Nada de "você falhou" ou "não quebre a sequência".

## Gráficos

Barras de uma cor para XP; radar comparando hoje com 28 dias atrás; um gráfico pequeno por atributo, todos na mesma escala. Os valores também ficam disponíveis em tabela.
