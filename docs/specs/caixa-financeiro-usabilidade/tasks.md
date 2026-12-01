# Tasks: Usabilidade e Layout do Caixa e do Financeiro

Referências: ./prd.md, ./techspec.md

Ordem: prioridade do PRD primeiro (RF1, RF2, RF7, RF8, RF11), depois o restante. Cada task atualiza os testes existentes que ela quebrar. Ao final de cada task rodar `npm run lint`; ao final do grupo, `npm run build`. RF6 e RF13 ficam fora (adendo após a passada em homologação).

## Base compartilhada

- [x] T1 — Criar o componente `ListaItem` (linha/cartão tocável de 2–3 linhas, com seta, foco visível e alvo ≥ 44 px) no design system
  - Arquivos: `src/components/ui/ListaItem/ListaItem.tsx`, `ListaItem.styles.ts`, `ListaItem.test.tsx`, `index.ts`
  - Pronto quando: renderiza como link (`href`) ou botão (`onClick`), usa só tokens do tema, funciona nos temas claro e escuro, e os testes (teclado, foco, papel semântico) passam.

- [x] T2 — Estender `Diferenca`/`describeDiferenca` com rótulos para zero ("Sem diferença") e ausente ("Sem conferência") por prop opcional, sem mudar o padrão atual
  - Arquivos: `src/components/caixa/Diferenca.tsx`, `src/components/caixa/format.ts`, `format.test.ts`
  - Pronto quando: o uso novo mostra os rótulos em texto; `ResumoFechamento`, `comprovanteTurnoPdf` e seus testes continuam passando sem alteração.

## Caixa: caixas anteriores (RF1)

- [x] T3 — Criar `CaixaFechadoCard` (período, quem abriu/fechou, entradas, saídas, diferença; cartão inteiro leva ao extrato)
  - Arquivos: `src/components/caixa/CaixaFechadoCard/CaixaFechadoCard.tsx`, `.styles.ts`, `.test.tsx`, `index.ts`
  - Pronto quando: o cartão inteiro é o alvo do link para `/caixa/historico/<id>`, com `aria-label` descritivo; a diferença aparece em texto; no celular as três linhas cabem sem corte em 390 px.

- [x] T4 — Trocar a `Table` do histórico pela lista de `CaixaFechadoCard`, remover a coluna condicional de diferença e ajustar o esqueleto
  - Arquivos: `src/components/caixa/HistoricoCaixasPage/HistoricoCaixasPage.tsx`, `.styles.ts`, `HistoricoCaixasPage.test.tsx`
  - Pronto quando: ≥ 3 caixas por tela em 390×844 com a diferença visível; paginação, filtro de período e estados (carregando, erro, vazio, sem permissão) continuam funcionando; testes atualizados passam.

## Caixa: extrato (RF2–RF5)

- [x] T5 — Função pura `agruparPorTurno(movimentos, turnos)` com o tipo `GrupoTurno`
  - Arquivos: `src/components/caixa/movimentos.ts`, `movimentos.test.ts`
  - Pronto quando: agrupa preservando a ordem, trata `turnoId` nulo e turno desconhecido, e o teste unitário cobre caixa de um turno, vários turnos e movimentos sem turno.

- [x] T6 — Criar `ResumoExtrato` (período, responsáveis, fundo, entradas, saídas, diferença e quadro "Entradas por forma de pagamento") e usá-lo em `ExtratoCaixaPage`
  - Arquivos: `src/components/caixa/ResumoExtrato/ResumoExtrato.tsx`, `.styles.ts`, `.test.tsx`, `index.ts`; `src/components/caixa/ExtratoCaixaPage/ExtratoCaixaPage.tsx`; se preciso, extrair a lista de formas de `RecebidoPorForma.tsx`
  - Pronto quando: celular e desktop mostram as mesmas informações; o total por forma bate com `totaisPorForma`; sem dados do caixa (acesso direto), o resumo mostra o estado "dados do caixa indisponíveis" e ainda exibe totais e formas calculados dos movimentos; `RecebidoPorForma` continua passando nos testes.

- [x] T7 — Extrair `BarraExtrato` de `MovimentosLista` (filtros de tipo e turno + exportação CSV/PDF na mesma área; no celular, "Exportar" abre as duas opções em `BottomSheet`)
  - Arquivos: `src/components/caixa/BarraExtrato/BarraExtrato.tsx`, `.styles.ts`, `.test.tsx`, `index.ts`; `src/components/caixa/MovimentosLista.tsx`, `MovimentosLista.styles.ts`
  - Pronto quando: tipo, turno, CSV e PDF ficam na mesma área nos dois tamanhos, com a hierarquia filtrar/exportar visível; as ações continuam recebendo os movimentos filtrados e o rótulo "(filtrado)".

- [x] T8 — Criar `MovimentoItem` (linha compacta expansível para o celular: tipo, forma, valor e data/hora; usuário e motivo ao tocar)
  - Arquivos: `src/components/caixa/MovimentoItem/MovimentoItem.tsx`, `.styles.ts`, `.test.tsx`, `index.ts`
  - Pronto quando: o botão tem `aria-expanded`, o alvo de toque é ≥ 44 px, a linha fechada ocupa até 2 linhas e o detalhe mostra usuário e motivo.

- [x] T9 — Aplicar em `MovimentosLista`: `MovimentoItem` no celular (`useIsMobile`), tabela no desktop agrupada por turno (cabeçalho por grupo, ou linha de contexto quando há um turno só), sem "Turno de …" repetido
  - Arquivos: `src/components/caixa/MovimentosLista.tsx`, `MovimentosLista.styles.ts`, `MovimentosLista.test.tsx`; ajuste em `src/components/ui/Table` apenas se `TableCell` não aceitar `colSpan`
  - Pronto quando: a tabela não repete "Turno de …" por linha; o cabeçalho do grupo se repete com "(cont.)" quando o grupo atravessa a página; um extrato de 23 movimentos exige claramente menos rolagem em 390 px sem perder tipo, forma, valor e data/hora; paginação e filtros seguem corretos.

## Financeiro: abas, fluxo e categorias (RF7–RF10)

- [x] T10 — Abas sem corte em 390 px: padding/fonte ajustados, variante `segmentada` no celular e degradê de rolagem em `Tabs` quando houver overflow
  - Arquivos: `src/components/ui/Tabs/Tabs.styles.ts`, `Tabs.tsx`, `Tabs.test.tsx`; `src/components/financeiro/FinanceiroPage/FinanceiroPage.tsx`, `FinanceiroPage.test.tsx`
  - Pronto quando: as três abas aparecem inteiras em 390 px; navegação por setas, Home e End continua; nenhum outro uso de `Tabs` regride.
  - Nota da execução: resolvido só com a variante `segmentada` no celular (`FinanceiroPage`); `Tabs` não foi alterado. O degradê de rolagem ficou de fora porque as três abas cabem a partir de ~310 px; abaixo disso (ex.: 320 px) elas ainda podem rolar sem indício. Conferir visualmente em T17.

- [x] T11 — Fluxo de caixa: saldo do período antes dos controles no celular, com controles recolhidos e resumo do período atual ("Este mês · 01/11 a 30/11")
  - Arquivos: `src/components/financeiro/FluxoCaixa/FluxoCaixa.tsx`, `FluxoCaixa.styles.ts`, `FluxoCaixa.test.tsx`
  - Pronto quando: em 390×844 o saldo aparece sem rolagem; os controles abrem ao toque e aplicam período como hoje; no desktop continuam visíveis lado a lado; estados de erro, carregamento e período inválido mostram o controle de forma acessível (com erro de período o bloco abre sozinho).

- [x] T12 — Remover chamadas duplicadas de criação: "Lançar despesa" nas Saídas e "Novo lançamento" no estado vazio de Lançamentos
  - Arquivos: `src/components/financeiro/ComposicaoFluxo/ComposicaoFluxo.tsx`, `src/components/financeiro/FluxoCaixa/FluxoCaixa.tsx`, `src/components/financeiro/LancamentosLista/LancamentosLista.tsx`, `src/components/financeiro/FinanceiroPage/FinanceiroPage.tsx` e os testes dos quatro
  - Pronto quando: nenhuma tela repete a mesma chamada de criação; "Criar categoria" e "Limpar filtros" seguem; a prop `onLancarDespesa` não existe mais; tipos e testes passam.

- [x] T13 — Categorias no celular: filtro de tipo que cabe em 390 px e cada categoria em uma linha (nome, situação, editar)
  - Arquivos: `src/components/financeiro/CategoriasLista/CategoriasLista.tsx`, `CategoriasLista.test.tsx`, `src/components/financeiro/Financeiro.styles.ts` (e `OptionGroup.styles.ts` só se o estouro vier dele)
  - Pronto quando: "Despesas" não é cortado em 390 px; cada categoria ocupa uma linha, com nome truncado e botão de editar com alvo ≥ 44 px; hierarquia de filhas continua visível; o desktop não muda.

## Financeiro: novo lançamento (RF11–RF12)

- [x] T14 — Reordenar o formulário: Tipo → Categoria → Valor (destaque) → Data → Forma de pagamento → Descrição, mantendo validações e comportamento do "pelo caixa"
  - Arquivos: `src/components/financeiro/LancamentoModal/LancamentoForm.tsx`, `LancamentoModal.styles.ts`, `LancamentoModal.test.tsx`
  - Pronto quando: Valor e Categoria aparecem na primeira tela em 390×844 e o Salvar fica visível, inclusive com o teclado de valor aberto (testar ou documentar o resultado); ordem de foco coerente; edição de lançamento travado (pelo caixa) continua igual.

- [x] T15 — Bloco recolhido "Mais detalhes" (Pago a/Recebido de, Documento, Observação) com `Accordion`
  - Arquivos: `src/components/financeiro/LancamentoModal/LancamentoForm.tsx`, `LancamentoModal.styles.ts`, `LancamentoModal.test.tsx`
  - Pronto quando: o bloco inicia fechado no cadastro e aberto na edição se algum campo estiver preenchido; erro de validação em campo recolhido abre o bloco e leva o foco ao campo; os valores continuam indo no envio.

- [x] T16 — Motivo do interruptor "Saiu da gaveta" visível: texto em `colors.text`, logo abaixo do interruptor, com ícone, ligado por `aria-describedby`
  - Arquivos: `src/components/financeiro/LancamentoModal/LancamentoForm.tsx`, `LancamentoModal.styles.ts`, `LancamentoModal.test.tsx`
  - Pronto quando: com o interruptor desabilitado o motivo correto aparece (sem caixa aberto; forma diferente de dinheiro; data diferente de hoje; verificando o caixa); com ele habilitado o texto some; contraste AA nos dois temas.

## Fechamento

- [ ] T17 — Verificação final: lint, testes, build e conferência manual em 390×844 e 1366×800, temas claro e escuro
  - Arquivos: nenhum novo; registrar o resultado no fim deste arquivo
  - Pronto quando: `npm run lint`, os testes e `npm run build` passam; todos os critérios de aceite do PRD (exceto RF6/RF13) foram conferidos nas telas; pendências viram itens novos em `tasks.md`.

## Resultado da verificação (T17 parcial)

Feito em 2026-12-01:
- `npm run lint`: 0 erros (95 avisos, todos preexistentes).
- `npm run build`: passou.
- `npx tsc --noEmit`: sem erros.
- `npx vitest run`: 5565 de 5569 testes passam. As 4 falhas não vêm desta feature e já existiam:
  - `CaixaPage.test.tsx`, `MinhaEmpresa.test.tsx` e `UsuariosList.test.tsx` esperam o link "Ir para o início" em `/dashboard`, mas `ErroSemPermissao` aponta para `/`.
  - `src/styles/tokens.test.ts` acusa `outline-color: warn` em `src/components/form/PlateField.styles.ts`.

Pendente (por isso T17 continua aberta): a conferência visual em 390×844 e 1366×800, nos temas claro e escuro, não foi feita porque exige o app rodando com login e dados. Conferir em especial:
- ≥ 3 caixas por tela no histórico (T4);
- saldo do período sem rolagem no fluxo de caixa (T11);
- Valor e Categoria na primeira tela e Salvar visível com o teclado de valor aberto (T14);
- abas e filtro de tipo sem corte em 390 px (T10, T13), incluindo 320 px para as abas;
- extrato de 23 movimentos com menos rolagem (T9).
