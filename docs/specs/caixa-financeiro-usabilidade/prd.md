# PRD: Usabilidade e Layout do Caixa e do Financeiro

## Problema
Uma navegação pelos módulos de Caixa (histórico e extrato de caixas fechados) e Financeiro (fluxo de caixa, lançamentos, categorias e novo lançamento), em celular (390×844) e desktop (1366×800), mostrou pontos que deixam o operador e o gestor mais lentos ou sem a informação que procuram. Foram só consultas: nada foi aberto, fechado ou salvo.

**Caixa**
- **Histórico de caixas (celular):** cada caixa vira uma lista de 8 linhas "rótulo / valor", então poucos caixas cabem por tela. Não mostra a diferença da conferência no fechamento nem o saldo, que é o que o gestor procura ao auditar. No desktop também falta a diferença. A única ação, "Ver extrato", é um link pequeno em vez de a linha inteira ser tocável.
- **Extrato de um caixa fechado:**
  - No celular, cada movimento ocupa cerca de 6 linhas, e 23 movimentos viram uma rolagem enorme.
  - No desktop, a coluna Usuário repete "Turno de …" em todas as linhas, o que só gera ruído.
  - O cartão de resumo é diferente nos dois tamanhos: o celular mostra quem abriu e quem fechou, o fundo, as entradas e as saídas; o desktop mostra só entradas e saídas.
  - O resumo não traz o total por forma de pagamento nem a diferença do fechamento. O filtro por turno e os botões de CSV e PDF ficam empilhados à direita, separados dos filtros por tipo.
- **Caixa aberto:** não foi possível ver nesta navegação (a conta estava com o caixa fechado e abrir seria uma alteração real). Precisa de uma passada própria.

**Financeiro**
- **Abas (celular):** "Categorias" fica cortada no canto direito, sem indicação de que há mais conteúdo.
- **Fluxo de caixa (celular):** os controles de período (atalhos, "Personalizar período" e "Ver por Dia/Mês") ocupam cerca de 300 px antes do primeiro número. O saldo do período, que é o que se quer ver primeiro, fica abaixo da dobra em telas menores.
- **Chamadas repetidas:** "Novo lançamento" aparece no topo e de novo no estado vazio de Lançamentos; "Lançar despesa" repete a ação nas Saídas.
- **Categorias (celular):** o seletor de tipo (Todas, Receitas, Despesas) estoura a largura e corta "Despesas". Cada categoria usa 3 linhas (Nome, Situação, Ações) para exibir um nome, um selo e um ícone de lápis.
- **Novo lançamento (celular):** são 9 campos de peso igual, e o Valor, que é o dado principal, vem depois da Descrição e sem destaque. O formulário passa de uma tela. O interruptor "Saiu da gaveta do caixa" fica no fim, desabilitado, sem explicação visível do motivo.
- **Lançamentos:** não foi possível avaliar a lista com dados (a conta só tem a lista vazia).

## Objetivo
Quem opera o caixa e quem audita o financeiro encontram o número que procuram nas primeiras telas, em celular e desktop, com menos rolagem e menos toques, sem mudar nenhuma regra de negócio.

## Usuário-alvo
- **Caixa e Manobrista:** consultam e lançam no celular, em pouco tempo, no meio da operação.
- **Gerente e Administrador:** auditam caixas fechados e acompanham o fluxo financeiro, no desktop e no celular.

## Requisitos funcionais

### Caixa
- RF1: Na lista de caixas anteriores, cada caixa mostra em poucas linhas o essencial: período, quem abriu e fechou, entradas, saídas e a diferença do fechamento. A caixa inteira abre o extrato, e o texto "Ver extrato" deixa de ser o único alvo.
- RF2: O resumo do extrato é o mesmo no celular e no desktop (período, responsáveis, fundo, entradas, saídas e diferença do fechamento) e mostra o total por forma de pagamento.
- RF3: Os movimentos do extrato ocupam menos espaço por item no celular (linha compacta com tipo, forma, valor e data/hora, e o restante sob demanda).
- RF4: Na tabela do extrato, a informação de turno aparece uma vez (agrupada por turno ou em coluna própria), e não repetida em cada usuário.
- RF5: Filtros e exportação do extrato ficam agrupados de forma coerente (tipo, turno, CSV e PDF na mesma área).
- RF6: Uma navegação própria do caixa aberto (resumo, gaveta, ações, movimentos, gráficos e linha do tempo) é feita em celular e desktop, e as melhorias encontradas viram novos requisitos antes do design.

### Financeiro
- RF7: As abas do financeiro cabem na largura do celular ou indicam claramente que há rolagem; nenhuma aba aparece cortada.
- RF8: No fluxo de caixa, o saldo do período aparece antes dos controles de período no celular, e os controles ocupam menos altura (ficam recolhidos por padrão, mostrando o período atual).
- RF9: Cada tela tem uma ação principal de criação em evidência, sem repetir a mesma chamada várias vezes na mesma tela (estado vazio com ação própria é permitido quando não duplica o botão visível do topo).
- RF10: Em Categorias, o filtro de tipo cabe na largura do celular, e cada categoria usa uma linha compacta (nome, situação e ação).
- RF11: No Novo lançamento, o Valor e a Categoria vêm primeiro; os campos secundários (Pago a, Documento, Observação) ficam em um bloco recolhido ("Mais detalhes"); a ação de salvar permanece sempre visível.
- RF12: O interruptor "Saiu da gaveta do caixa" explica quando está desabilitado e por quê (por exemplo, caixa fechado ou forma de pagamento diferente de dinheiro).
- RF13: A lista de lançamentos, depois de preenchida, é revisada em uma passada própria com dados reais, e as melhorias encontradas viram novos requisitos antes do design.

## Fora de escopo
- Mudanças nas regras de negócio do caixa e do financeiro (cálculo de esperado, retiradas, fluxo, categorias).
- O formulário de assumir turno e fechar caixa (já tratado em `conferencia-turno-agil`).
- Outros módulos (pátio, faturas, notas fiscais, mensalistas) e o menu lateral.
- Novas exportações além das existentes (CSV e PDF do extrato).

## Critérios de aceite
- [ ] No celular, a lista de caixas anteriores mostra pelo menos 3 caixas por tela de 844 px, com a diferença do fechamento visível, e tocar na caixa inteira abre o extrato.
- [ ] O resumo do extrato mostra as mesmas informações no celular e no desktop, incluindo o total por forma de pagamento.
- [ ] Um extrato com 23 movimentos exige claramente menos rolagem no celular do que hoje, sem perder tipo, forma, valor e data/hora.
- [ ] A tabela do extrato não repete "Turno de …" em cada linha.
- [ ] Nenhuma aba, seletor ou rótulo aparece cortado em 390 px de largura nas telas do caixa e do financeiro.
- [ ] No fluxo de caixa, o saldo do período aparece sem rolagem em 390×844.
- [ ] O Novo lançamento mostra Valor e Categoria na primeira tela e o botão Salvar sempre visível; os campos secundários ficam recolhidos.
- [ ] O estado desabilitado de "Saiu da gaveta do caixa" tem texto explicando o motivo.
- [ ] Contraste, rótulos e foco continuam nível AA, e os dois temas (claro e escuro) funcionam em todas as telas alteradas.

## Métricas de sucesso
- Menos rolagem e menos toques para auditar um caixa fechado e para criar um lançamento.
- Menos cortes e quebras de layout em larguras de celular.

## Questões em aberto
- A navegação do caixa aberto e da lista de lançamentos com dados (RF6 e RF13) depende de uma conta com caixa aberto e lançamentos, ou de autorização para abrir um caixa de teste. Hoje não foi possível ver essas telas.
- A conta usada tem apontamento para o ambiente `api.murel.com.br`; convém usar uma conta/ambiente de homologação para a próxima passada, em que será preciso abrir caixa e lançar.
- Prioridade: se for preciso reduzir o escopo, começar por RF1, RF2, RF7, RF8 e RF11, que removem os maiores atritos no uso diário.

Referência: navegação feita em 2026-11-30, em 390×844 e 1366×800, tema claro.
