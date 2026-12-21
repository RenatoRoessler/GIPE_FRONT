# Tasks: Recebimento antecipado

Referências: ./prd.md, ./techspec.md, ./design.md

Regras para todas as tasks: seguir `code-best-practices` e `styled-components-best-practices`; nenhum valor visual solto (só tokens do tema); ao fim de cada task rodar o teste da própria task e `npm run lint`. O `POST /pagamento-antecipado` **não** deve ser chamado contra o ambiente real: só testes com mock.

## Dados e serviço

- [x] T1 — Criar os tipos do recebimento antecipado
  - Arquivos: `src/types/recebimentoAntecipado.ts`
  - Pronto quando: exporta `FaixaAntecipado`, `TabelaAntecipado` e `PagamentoAntecipadoPayload` como no Tech Spec; `npx tsc --noEmit` passa.

- [x] T2 — Mapper da tabela de preço
  - Arquivos: `src/lib/api/services/recebimentoAntecipado.mapper.ts`, `src/lib/api/services/recebimentoAntecipado.mapper.test.ts`
  - Pronto quando: `fromTabelaAntecipado(data, dataHoraEntrada)` ordena por minutos, descarta faixa com valor ≤ 0, minutos inválidos ou hora ilegível, corta "HH:MM:SS" para "HH:MM", calcula `proximoDia` (limite ≤ HH:MM da entrada, inclusive 24h exatas) e devolve `faixas: []` para resposta fora do formato; testes cobrem o exemplo real (7 faixas, diária 05:20 com entrada 17:20) e esses casos.

- [x] T3 — Serviço de consulta e de pagamento
  - Arquivos: `src/lib/api/services/recebimentoAntecipado.ts`, `src/lib/api/services/recebimentoAntecipado.test.ts`
  - Pronto quando: `consultarTabelaAntecipado(patioId, dataHoraEntrada, signal?)` faz `GET /patio/{id}/tabela-preco` e usa o mapper; `registrarPagamentoAntecipado(patioId, payload)` faz `POST /patio/{id}/pagamento-antecipado` com `{ valor, formaPagamento }` e devolve `void`; testes (padrão de `patio.test.ts`) conferem caminho, método, corpo e propagação do `ApiError`.

## Regras e hooks

- [x] T4 — Regras puras de apresentação
  - Arquivos: `src/components/veiculos/RecebimentoAntecipado/recebimentoAntecipado.ts`, `src/components/veiculos/RecebimentoAntecipado/recebimentoAntecipado.test.ts`
  - Pronto quando: `rotuloDoPeriodo` ("1h", "2h", "1h30", "Diária"), `rotuloLongoDoPeriodo` ("Até 2 horas", "Diária"), `textoLimite` ("Pode sair até 19:20" / "… 05:20 de amanhã"), `faixaPadrao` (mais próxima de 120 min, empate na menor), `formaPadrao` (Pix se aceito, senão a primeira) e `textoBotao` ("Receber R$ 10,00 no Pix", "em dinheiro", "no crédito", "no débito") têm testes com os casos de borda (tabela sem 2h, uma só faixa, sem Pix).

- [x] T5 — Hooks de consulta e de mutação
  - Arquivos: `src/components/veiculos/RecebimentoAntecipado/useTabelaAntecipado.ts`, `src/components/veiculos/RecebimentoAntecipado/usePagamentoAntecipado.ts`, `src/components/veiculos/RecebimentoAntecipado/hooks.test.tsx`
  - Pronto quando: `useTabelaAntecipado(entrada)` usa chave `["tabela-preco", patioId]`, `staleTime` de 60 s e `refetchOnWindowFocus: false`; `usePagamentoAntecipado(patioId)` chama o serviço e, no sucesso, invalida `PATIO_QUERY_KEY` e `CAIXA_KEY`, sem atualização otimista; testes com `QueryClientProvider` e serviço mockado cobrem os dois.

## Design system

- [x] T6 — `sublabel` no `OptionGroup`
  - Arquivos: `src/components/ui/OptionGroup/OptionGroup.tsx`, `src/components/ui/OptionGroup/OptionGroup.styles.ts`, `src/components/ui/OptionGroup/OptionGroup.test.tsx`
  - Pronto quando: `OptionGroupOption.sublabel?: string` mostra uma segunda linha no tile (só na variante `tile`), em coluna e centralizada, com `fontSizes.xs` e cor do tema (selecionado herda a do tile); sem `sublabel` o tile fica idêntico ao de hoje; teste novo para `sublabel` e todos os testes existentes do componente passam.

## Interface

- [x] T7 — `ResumoPeriodo`
  - Arquivos: `src/components/veiculos/RecebimentoAntecipado/ResumoPeriodo.tsx`, `src/components/veiculos/RecebimentoAntecipado/RecebimentoAntecipado.styles.ts`, `src/components/veiculos/RecebimentoAntecipado/ResumoPeriodo.test.tsx`
  - Pronto quando: mostra o rótulo longo do período, o valor (`formatBRL`) em destaque e o `textoLimite`, com fundo `surfaceMuted`, borda `border` e `aria-live="polite"`; o teste cobre "amanhã" e a diária.

- [x] T8 — `RecebimentoConfirmado`
  - Arquivos: `src/components/veiculos/RecebimentoAntecipado/RecebimentoConfirmado.tsx`, `src/components/veiculos/RecebimentoAntecipado/RecebimentoConfirmado.test.tsx`
  - Pronto quando: mostra o check em `success` sobre `successSoft`, "Recebimento registrado", valor, forma e horário limite em `role="status"`, e o botão "Concluir" chama `onConcluir`; teste cobre o texto e o clique.

- [x] T9 — `RecebimentoAntecipadoStep`
  - Arquivos: `src/components/veiculos/RecebimentoAntecipado/RecebimentoAntecipadoStep.tsx`, `src/components/veiculos/RecebimentoAntecipado/index.ts`, `src/components/veiculos/RecebimentoAntecipado/RecebimentoAntecipadoStep.test.tsx`
  - Pronto quando: monta cabeçalho (ticket + `PlateDisplay`), períodos (`OptionGroup`, `columns={4}`, `sublabel` com o valor e `ariaLabel` completo), `ResumoPeriodo`, formas aceitas pela empresa (`useMeiosPagamento`, com ícones de `saidaIcons`), `InlineNotice` com o horário e o botão fixo (sticky) "Receber R$ X no <forma>"; período e forma padrão derivados na renderização (sem `useEffect`); estados de carregamento (skeleton), erro e vazio da tabela e dos meios (com "Tentar de novo"), enviando (tudo travado, "Registrando recebimento…", guarda contra duplo toque), erro ao registrar (banner via `mensagensDoErro`, escolhas preservadas) e sucesso (chama `onRecebido`); testes cobrem os padrões, a troca de período e forma atualizando resumo e botão, as 7 faixas em grade, cada estado e o payload enviado (`valor` do período e `formaPagamento` numérico).

## Integração

- [x] T10 — Botão "Receber Antecipado" no comprovante
  - Arquivos: `src/components/veiculos/ReciboEntradaStep/ReciboEntradaStep.tsx`, `src/components/veiculos/ReciboEntradaStep/ReciboEntradaStep.test.tsx`
  - Pronto quando: nova prop opcional `onReceberAntecipado`; com ela, aparece o `Button variant="primary"` "Receber Antecipado" antes de "Concluir" e chama a prop ao clicar; sem ela, a tela é idêntica à de hoje e os testes atuais continuam passando.

- [x] T11 — Etapas de cobrança no `EntradaVeiculoModal`
  - Arquivos: `src/components/veiculos/EntradaVeiculoModal/EntradaVeiculoModal.tsx`, `src/components/veiculos/EntradaVeiculoModal/EntradaVeiculoModal.test.tsx`
  - Pronto quando: estado `recebimento` (`fechado` / `cobrando` / resumo) leva do comprovante à etapa "Cobrar antecipado" (título do modal atualizado) e ao `RecebimentoConfirmado`; "Voltar" (`BackButton`) volta ao comprovante sem cobrar; durante o envio, voltar e fechar ficam travados; fechar em qualquer etapa mantém o comportamento atual (entrada já registrada conclui sem descartar); "Concluir" da confirmação usa o `handleConcluir` existente; teste de fluxo: comprovante → cobrar → sucesso → concluir, e voltar sem registrar pagamento.

## Fechamento

- [ ] T12 — Verificação final
  - Arquivos: nenhum novo (ajustes pontuais se algo falhar)
  - Pronto quando: `npm run lint`, `npx tsc --noEmit`, `npx vitest run` e `npm run build` passam; conferido no navegador (celular e desktop, tema claro e escuro) com o veículo de teste, com a etapa de cobrança aberta até a tela de confirmação **sem** disparar o POST real; critérios de aceite do PRD revisados um a um.

- [ ] T13 — Registrar no changelog do produto
  - Arquivos: o arquivo de origem do changelog que gera `src/generated/changelog.json` (seguir o padrão dos commits `chore(changelog)` recentes)
  - Pronto quando: a novidade "Receber Antecipado na entrada" aparece no histórico de atualizações, no mesmo formato das anteriores.
