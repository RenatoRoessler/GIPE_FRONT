# Tasks: Notas Fiscais — novo layout e lançamento pela tela

Referências: ./prd.md, ./design.md, ./techspec.md, ./backend-gaps.md

Antes de cada task de código: seguir `code-best-practices` e `styled-components-best-practices`; ao final, `npm run lint` e os testes do que mudou.

- [x] T1 — Tipos e leitura tolerante das listas
  - Arquivos: `src/types/notaFiscal.ts`, `src/lib/api/services/notaFiscal.ts` (`fromNotaResponse`), `src/lib/api/services/notaFiscal.test.ts`
  - Pronto quando: `NotaFiscal` tem os campos novos (nome, servico, status, numeroNfse, chaveAcesso, codigoVerificacao, dataEmissaoNfse, possuiPdf, nfseEmissaoGuid, descricaoFormaPagamento), existem `HistoricoNota`, `DetalheNota` e `LancamentoPayload`, e os testes do mapeamento cobrem campo ausente e valores reais da API.

- [x] T2 — Serviços de escrita e detalhe
  - Arquivos: `src/lib/api/services/notaFiscal.ts`, `src/lib/api/services/notaFiscal.test.ts`
  - Pronto quando: `getNota`, `lancarNota`, `editarLancamento`, `desfazerLancamento`, `descartarNota` e `restaurarNota` existem; `toLancamentoFormData` (função pura) omite campos vazios, manda o documento sem máscara e a data em ISO; o nome do campo do motivo foi conferido no Swagger; testes cobrem corpo e rota de cada chamada.

- [x] T3 — Schemas de formulário
  - Arquivos: `src/lib/schemas/notaFiscal.ts`, `src/lib/schemas/notaFiscal.test.ts`
  - Pronto quando: `lancamentoSchema` (número obrigatório, data obrigatória e não futura, documento opcional válido incluindo CNPJ alfanumérico, chave com 50 caracteres, PDF até 5 MB e tipo PDF) e `desfazerSchema` (motivo obrigatório, até 255) existem, com as mensagens do PRD e testes dos casos válidos e inválidos.

- [x] T4 — Regras puras da lista
  - Arquivos: `src/components/notas/notas.ts`, `src/components/notas/notas.test.ts`
  - Pronto quando: existem `filtrarNotas` (busca sem caixa e acento, documento por dígitos), `ehAtrasada`/`rotuloIdade` (dia civil, `hoje` injetável), `possivelDuplicada`, `periodoDoFiltro`, `textoCopiar` e `podeDesfazer`; `colunasVisiveis` é removida; testes cobrem cada regra e as bordas (2 dias, 10 minutos, sem placa).

- [x] T5 — Hooks e mutations
  - Arquivos: `src/components/notas/useNotas.ts`, `src/components/notas/notasKeys.ts`, teste em `src/components/notas/useNotas.test.tsx`
  - Pronto quando: `useDetalheNota` e as mutations de lançar, editar, desfazer, descartar e restaurar existem e invalidam pendentes, lançadas e o detalhe; teste confirma a invalidação e que erro do back chega a quem chamou.

- [x] T6 — Componente `Chips` do design system
  - Arquivos: `src/components/ui/Chips/` (`Chips.tsx`, `Chips.styles.ts`, `index.ts`, `Chips.test.tsx`)
  - Pronto quando: grupo de filtros em pílula com `aria-pressed`, alvo mínimo de toque, foco visível, só tokens do tema; teste cobre seleção e teclado.

- [x] T7 — `Toast` com ação
  - Arquivos: `src/components/ui/Toast/Toast.tsx`, `Toast.styles.ts`, teste novo
  - Pronto quando: `actionLabel`/`onAction` opcionais renderizam o botão **Desfazer** e chamam a ação; sem eles nada muda nos usos atuais; testes dos dois casos e dos usos existentes passam.

- [x] T8 — `ArquivoCampo` do design system
  - Arquivos: `src/components/ui/ArquivoCampo/` (componente, estilos, `index.ts`, teste)
  - Pronto quando: escolhe `.pdf`, mostra nome e tamanho, permite remover, exibe erro, funciona por teclado e tem rótulo acessível; teste cobre escolher, remover e erro.

- [x] T9 — `NotaCard`
  - Arquivos: `src/components/notas/NotaCard/` (componente, estilos, `index.ts`, teste), `src/components/notas/Notas.styles.ts`
  - Pronto quando: o card mostra título, valor, cliente, documento, pagamento e datas conforme a aba, com as etiquetas (tempo, Sem CPF/CNPJ, Possível duplicada, Lançada) e as ações certas por aba; texto longo quebra; teste cobre pendente, lançada, sem nome e sem documento.

- [x] T10 — `NotasList` em grade de cards
  - Arquivos: `src/components/notas/NotasList/NotasList.tsx`, `NotasList.test.tsx`, `src/components/notas/Notas.styles.ts`
  - Pronto quando: a lista usa `NotaCard` numa grade responsiva, com resumo (total e quantidade), carregando, vazio, nada encontrado (com "Limpar filtros") e erro com nova tentativa; a tabela e os estilos de linha antigos são removidos; testes reescritos passam.

- [x] T11 — `LancamentoModal` (lançar e editar)
  - Arquivos: `src/components/notas/LancamentoModal/` (componente, estilos, `index.ts`, teste)
  - Pronto quando: resumo do pedido, "Copiar dados para emitir" (só em lançar), campos e validações do schema, máscara e validação do documento ao sair do campo, `ArquivoCampo` para o PDF, erro de número repetido no campo, `ErrorBanner` para outras falhas, envio com "Enviando…" e foco no primeiro erro; teste cobre lançar só com número e data, com PDF, editar e os erros.

- [x] T12 — `DetalheNotaModal`
  - Arquivos: `src/components/notas/DetalheNotaModal/` (componente, estilos, `index.ts`, teste)
  - Pronto quando: mostra resumo, documento, dados da nota (com "PDF anexado" quando houver), alerta de possível duplicada e histórico do mais recente ao mais antigo, com carregando e erro com nova tentativa; o rodapé oferece Descartar, Desfazer lançamento (só se `podeDesfazer`) e a ação principal; teste cobre os três estados e as ações.

- [x] T13 — `DesfazerLancamentoModal`
  - Arquivos: `src/components/notas/DesfazerLancamentoModal/` (componente, estilos, `index.ts`, teste)
  - Pronto quando: explica que não cancela a nota no portal, exige o motivo, envia e fecha; teste cobre motivo vazio e sucesso.

- [x] T14 — Montagem da tela
  - Arquivos: `src/components/notas/NotasFiscaisPage/NotasFiscaisPage.tsx`, `NotasFiscaisPage.test.tsx`, `src/components/notas/aba.ts`
  - Pronto quando: abas com contagem, busca (zera ao trocar de aba), `Chips` de filtro, Lançadas com Este mês/Mês passado/Escolher período (`FiltroPeriodo`), os três diálogos ligados aos cards, avisos com Desfazer (lançar, editar, descartar) e acesso negado sem nenhuma nota; testes cobrem os fluxos de lançar, editar, desfazer lançamento e descartar com desfazer.

- [x] T15 — Acabamento, acessibilidade e verificação
  - Arquivos: arquivos tocados nas tasks anteriores
  - Pronto quando: sem hex ou espaçamento solto (só tokens); celular e desktop, temas claro e escuro, só por teclado, foco devolvido ao fechar diálogos, `role="status"` no resumo e nos avisos; `npm run lint`, os testes das pastas afetadas e `npm run build` passam; conferido no navegador contra o protótipo (celular e desktop).

- [x] T16 — Atualizar documentação
  - Arquivos: `docs/specs/nota-fiscal/prd.md` (nota de que RF10 foi substituído por esta feature), `src/lib/implantacao.ts` e textos de ajuda/onboarding da tela, se citarem "só consulta"
  - Pronto quando: nenhum texto do sistema ou da spec anterior afirma que a tela é só de consulta; changelog atualizado conforme o processo do projeto.
