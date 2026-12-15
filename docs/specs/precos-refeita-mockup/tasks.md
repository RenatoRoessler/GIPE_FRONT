# Tasks: Gestão de Preços refeita conforme o protótipo (Fase 1)

Referências: ./prd.md, ./techspec.md

- [x] T1 — Token de cor por tipo de regra no tema
  - Arquivos: `src/styles/theme.ts`
  - Pronto quando: `colors.tipoRegra` existe nos dois temas e o `tsc` passa.

- [x] T2 — Filtros por tipo e situação
  - Arquivos: `src/components/precos/filtros.ts`, `filtros.test.ts`
  - Pronto quando: `tiposDisponiveis` e `filtrarPrecos` testados; padrão de situação `vigente`.

- [x] T3 — Detecção de conflito entre regras Padrão
  - Arquivos: `src/components/precos/conflitos.ts`, `conflitos.test.ts`
  - Pronto quando: casos com e sem conflito (dia, horário, categoria) passam.

- [x] T4 — Resumo de preço por tipo, copiar e encerrar vigência
  - Arquivos: `src/components/precos/resumoPreco.ts`, `src/lib/api/services/preco.mapper.ts` (+ testes)
  - Pronto quando: `resumoPreco`, `copiarPreco` e `encerrarVigencia` testados.

- [x] T5 — Estado do endereço e carga de dados sem busca e paginação
  - Arquivos: `PrecosCockpit/usePrecosUrlState.ts`, `usePrecos.ts`, `useSelecaoPrecos.ts` (+ testes)
  - Pronto quando: `tipo`, `situacao`, `preco` e `salvo` refletem no endereço; selecionar faz `push`; depois de criar abre a maior id.

- [x] T6 — Lista: filtros, cartão e alerta de conflito
  - Arquivos: `FiltrosPrecos/`, `PrecoCartao/`, `AlertaConflito/`, `DiasDaSemana/` (+ testes)
  - Pronto quando: renderizam como no protótipo e são acessíveis por teclado.

- [x] T7 — Detalhe: cabeçalho, menu ⋯ e abas Tarifa, Semana, Simular e Info
  - Arquivos: `PrecoDetalhe/`, `TarifaPreco/`, `InfoPreco/`, `MenuAcoesPreco/`, `useAcoesPreco.ts` (+ testes)
  - Pronto quando: as 4 abas mostram o conteúdo da regra; Encerrar vigência confirma e grava; Duplicar leva ao cadastro.

- [x] T8 — Cadastro aceita copiar uma regra
  - Arquivos: `PrecoWizard/PrecoWizard.tsx`, `src/app/(app)/precos/novo/page.tsx` (+ teste)
  - Pronto quando: `/precos/novo?copiarDe=<id>` abre o cadastro preenchido com " (cópia)" e salva como nova.

- [x] T9 — Tela: lista ↔ detalhe e limpeza
  - Arquivos: `PrecosCockpit/PrecosCockpit.tsx` (+ styles e teste); remove `EsteiraPlacas/`, `DockSimulador/`, `PrecoListaCompleta/`, `PrecoListItem/`
  - Pronto quando: fluxo lista → detalhe → voltar funciona, estados cobertos e nenhum código morto sobra.

- [ ] T10 — Verificação final
  - Arquivos: —
  - Pronto quando: `npm run lint`, `npx vitest run` e `npm run build` passam; telas conferidas no navegador a 390 px.
  - Situação: lint, `tsc` e build passam; testes de preços (273) passam. A suíte completa tem 6 falhas em 5 arquivos que já existiam antes (403 de Caixa, Minha Empresa e Usuários, Implantação/PassoPagamento e `tokens.test.ts` em `Implantacao.styles.ts` e `PlateField.styles.ts`). **Pendente**: conferir as telas no navegador a 390 px e em tela larga.
