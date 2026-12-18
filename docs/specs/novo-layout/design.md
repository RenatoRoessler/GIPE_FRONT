# Design Spec: Novo layout (Balcão × Gestão)

Insumo: análise do shell e das telas (ver `docs/design/novo-layout-gipe.pdf`). Modo: **operar**. Herda a identidade Murel (`PRODUCT.md`, `theme.ts`); muda estrutura, não paleta nem fontes.

## Direction contract
- **THESIS:** o portão nunca fica a mais de um toque; o admin trabalha em lista + detalhe, sem trocar de página. Recusa o menu de 19 itens e o cabeçalho que só diz "Olá".
- **OWN-WORLD:** asfalto/giz/amarelo Murel; faixa do portão no topo, menu em 4 domínios rotulados, blocos de 44px+ no Balcão.
- **STORY:** o operador digita a placa e age; o admin seleciona uma linha e vê o detalhe ao lado.
- **FIRST VIEWPORT (desktop):** faixa com placa + Entrada (único amarelo) + Saída + estado do dia (vagas, caixa); menu lateral expandido; conteúdo com painel de detalhe.
- **FORM:** casca única com duas densidades (Balcão para caixa/manobrista, Gestão para admin/gerente/financeiro).

## Fases
1. Casca e menu: faixa do portão, 4 domínios (Operação, Dinheiro, Clientes, Cadastros), menu expandido em ≥1280px.
2. Balcão (`/balcao`): home de caixa e manobrista.
3. Lista + detalhe (`MasterDetail`): painel ao lado em ≥1024px, folha no celular.
4. Largura útil e Ctrl+K (busca/atalho global).

## Fora de escopo
Planta do pátio (direção 3): depende de posição por vaga, não confirmada.
