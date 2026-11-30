# Tasks: Conferência Ágil de Turno e Fechamento

Referências: ./prd.md, ./techspec.md (design em ./design.md)

> Antes da T6, validar com o negócio/backend a regra do fundo na passagem de turno (techspec, Riscos item 1).

- [x] T1 — Regras puras de conferência agrupada
  - Arquivos: `src/components/caixa/conferenciaAgrupada.ts`, `src/components/caixa/conferenciaAgrupada.test.ts`
  - Pronto quando: existem funções para esperados (fundo, dinheiro, maquininha = demais formas), `distribuirMaquininha` (proporcional, em centavos, resto na última forma, esperado 0 vai para a primeira forma), `conferenciaPorForma`, `valorFundoEnvio` (fechamento e passagem, `null` quando fundo vazio) e `totaisConferencia`; testes cobrem soma exata, turno sem Dinheiro, sem formas eletrônicas, boleto/transferência no grupo, campos vazios = 0; `npm run test` passa nesse arquivo.

- [x] T2 — Schema e validação da nova conferência
  - Arquivos: `src/lib/schemas/caixa.ts`, `src/lib/schemas/caixa.test.ts`
  - Pronto quando: `conferenciaSchema` valida `{ fundoCaixa, dinheiro, maquininha, observacao }` (vazio aceito, inválido/negativo recusado com a mensagem atual); `toConferencias` removido; testes atualizados e passando.

- [x] T3 — Componente `CampoValor` no design system
  - Arquivos: `src/components/ui/CampoValor/CampoValor.tsx`, `CampoValor.styles.ts`, `index.ts`, `CampoValor.test.tsx`
  - Pronto quando: campo com prefixo "R$", valor grande, máscara de moeda (`maskMoney`), teclado `TECLADO_DECIMAL`, `error`, `disabled`, slot `esperado` ligado por `aria-describedby`; só tokens do tema; alvo de toque ≥ `layout.touchTarget`; testes de rótulo, erro e descrição acessível passam.

- [x] T4 — Hook `useConferencia` reescrito
  - Arquivos: `src/components/caixa/useConferencia.ts`
  - Pronto quando: guarda `{ fundoCaixa, dinheiro, maquininha, observacao }`, expõe `setField`, `errors`, `validate()` (inclui erro quando há valor sem forma correspondente no turno) e `montar(tipo)` que devolve o payload de `passarTurno`/`fecharCaixa` usando as funções da T1; tipos corretos (`tsc` sem erro nesse arquivo).

- [x] T5 — Componente `ConferenciaTurno` (formulário, faixas de esperado, totais)
  - Arquivos: `src/components/caixa/ConferenciaTurno.tsx`, `src/components/caixa/ConferenciaTurno.styles.ts`, `src/components/caixa/ConferenciaTurno.test.tsx`
  - Pronto quando: renderiza linha de contexto, três `CampoValor` com "Esperado pelo sistema" sempre visível, `Textarea` de observação (máx. 200) e rodapé com Total do turno e Total em caixa (com fundo) atualizando ao digitar; mostra `Diferenca` só em campo preenchido e diferente do esperado; totais em `role="status"`; testes cobrem esperados, totais e diferença.

- [x] T6 — Migrar Assumir turno
  - Arquivos: `src/components/caixa/PassarTurnoModal.tsx`
  - Pronto quando: usa `ConferenciaTurno` (título "Assumir turno", contexto "RECEBENDO DE <usuário> · início → hora atual", botão "Confirmar"), envia o payload da T4, mantém a busca do turno encerrado e a troca para `ResumoFechamento`; `closeOnBackdrop` desligado com valor digitado ou envio pendente.

- [x] T7 — Migrar Fechar caixa
  - Arquivos: `src/components/caixa/FecharCaixaModal.tsx`
  - Pronto quando: usa `ConferenciaTurno` (título "Fechar caixa", contexto "TURNO DE <usuário> · início → hora atual", botão `danger` "Fechar caixa"), mantém as duas fases e o `ResumoFechamento`; mesmo comportamento de backdrop da T6.

- [x] T8 — Remover código substituído e ajustar testes dos modais
  - Arquivos: `src/components/caixa/ConferenciaFields.tsx` (remover), `src/components/caixa/CaixaModais.test.tsx`, demais testes que citem os campos por forma
  - Pronto quando: nenhuma referência a `ConferenciaFields`/`toConferencias` no `src`; testes dos modais cobrem preenchimento, erro de API, envio do payload correto por forma e abertura do resumo; `ResumoFechamento.test.tsx` e testes de PDF seguem passando sem alteração.

- [x] T9 — Nota de conferência conjunta no resumo (opcional, risco 2 do techspec)
  - Arquivos: `src/components/caixa/ResumoFechamento.tsx`, `src/components/caixa/ResumoFechamento.test.tsx`
  - Pronto quando: o resumo avisa que PIX e cartões foram conferidos em conjunto e que a diferença por forma é proporcional; teste cobre o texto.

- [ ] T10 — Verificação final e checagem visual
  - Arquivos: —
  - Pronto quando: `npm run lint`, testes e `npm run build` passam; fluxo conferido no navegador em celular (teclado de toque aberto, totais e botão visíveis, sem rolagem horizontal) e no desktop, nos temas escuro e claro, para Assumir turno e Fechar caixa.
