# Tech Spec: Notas Fiscais — novo layout e lançamento pela tela

## Referências
- PRD: ./prd.md
- Design: ./design.md (resumo na seção "Design" abaixo)
- Lacunas do back (revalidadas no Swagger em 22/12/2026): ./backend-gaps.md
- Anterior: `docs/specs/nota-fiscal/` (tela só de consulta, que esta feature substitui)

## Design
- **Telas/estados:** abas Pendentes/Lançadas, resumo, busca, chips, grade de cards; diálogos de lançar/editar, detalhes (com histórico) e desfazer; avisos com "Desfazer". Estados: carregando, vazio, nada encontrado, erro, 403, atualizando (ver design.md).
- **Reaproveitados:** `Tabs`, `Input`, `Textarea`, `Button`, `Modal`, `StatusBadge`, `InlineNotice`, `ErrorBanner`, `Skeleton`, `FiltroPeriodo`, `Text`, `Toast`, `ListError`, `EmptyState`, `Checkbox` (se preciso).
- **Novos:**
  - `src/components/ui/Chips`: grupo de filtros em pílula (`aria-pressed`). `QuickAmountChips` é rádio de valores e fica como está; não é reaproveitado porque a semântica é de filtro e não de escolha de valor.
  - `src/components/ui/Toast`: ganha `actionLabel` e `onAction` opcionais (e `duration` já existe). Sem a ação, o comportamento atual não muda.
  - `src/components/ui/ArquivoCampo`: campo de arquivo (nome, tamanho, remover, erro).
  - `src/components/notas/NotaCard`, `LancamentoModal`, `DetalheNotaModal`, `DesfazerLancamentoModal`.
- **Tokens:** nenhum novo (lista no design.md).

## Arquitetura da solução

### Contrato do back (confirmado no Swagger e nas respostas reais)
| Operação | Endpoint | Corpo / resposta |
|---|---|---|
| Listar pendentes | `GET /nota-fiscal/pendentes` | lista de pedidos (abaixo) |
| Listar lançadas | `GET /nota-fiscal/lancadas?dataInicio&dataFim` | idem; 400 se início > fim |
| Detalhe | `GET /nota-fiscal/{id}` | `{ pedido, historico[] }` |
| Lançar | `POST /nota-fiscal/{id}/lancamento` | `multipart/form-data`: `NumeroNfse`*, `DataEmissao`, `Nome`, `Documento`, `CodigoVerificacao`, `ChaveAcesso`, `Pdf` |
| Editar lançamento | `PUT /nota-fiscal/{id}/lancamento` | mesmo corpo; 400 se não lançado ou lançado pelo sistema |
| Desfazer | `POST /nota-fiscal/{id}/desfazer-lancamento` | `{ motivo }` (JSON; confirmar no Swagger o nome do campo) |
| Descartar / restaurar | `POST /nota-fiscal/{id}/descartar` e `/restaurar` | sem corpo |

Pedido: `notaFiscalId, documento, nome, email, valor, status, dataSolicitacao, dataLancamento, nfseEmissaoGuid, statusNfse, padraoNfse, numeroNfse, chaveAcesso, codigoVerificacao, dataEmissaoNfse, possuiPdf, placa, servico, formaPagamento, formaPagamentoAntecipado, descricaoFormaPagamento`.
Histórico: `{ tipo, descricao, numeroNfse, motivo, responsavel, data }`.

### Tipos e serviços
- `src/types/notaFiscal.ts`: `NotaFiscal` passa a ter `nome`, `servico`, `status`, `numeroNfse`, `chaveAcesso`, `codigoVerificacao`, `dataEmissaoNfse`, `possuiPdf`, `nfseEmissaoGuid`, `descricaoFormaPagamento` (todos anuláveis, leitura tolerante como hoje). Novos: `HistoricoNota`, `DetalheNota`, `LancamentoPayload` (campos do formulário + `Pdf: File | null`).
- `src/lib/api/services/notaFiscal.ts`: acrescentar `getNota`, `lancarNota`, `editarLancamento`, `desfazerLancamento`, `descartarNota`, `restaurarNota`. `lancarNota` e `editarLancamento` montam `FormData` por uma função pura (`toLancamentoFormData`, campos vazios omitidos, `DataEmissao` em ISO, documento sem máscara); o `Content-Type` fica por conta do axios (com boundary).
- `src/lib/schemas/notaFiscal.ts`: `lancamentoSchema` (zod): `numero` obrigatório (só dígitos), `data` obrigatória e não futura, `documento` opcional válido (`isValidDocumentoAuto`), `nome` e `codigo` com limite de 150, `chave` com 50 caracteres quando preenchida, PDF `application/pdf` até 5 MB; `desfazerSchema` (`motivo` obrigatório, até 255).
- Mapeamento de erro do back: 400 de "chave/número repetido" vai para o campo *Número da nota*; "pedido já lançado" atualiza a lista e avisa; demais mensagens vão ao `ErrorBanner` do diálogo.

### Dados e estado
- `useNotas.ts`: mantém `useNotasPendentes` e `useNotasLancadas`; novos `useDetalheNota(id)` (consulta só com o diálogo aberto) e mutations `useLancarNota`, `useEditarLancamento`, `useDesfazerLancamento`, `useDescartarNota`, `useRestaurarNota`. Toda mutation invalida `NOTAS_PENDENTES_KEY`, `NOTAS_LANCADAS_KEY` e o detalhe do pedido.
- **Desfazer do aviso:** lançar → "Desfazer" chama `desfazerLancamento` com motivo fixo "Desfeito logo após o lançamento"; editar → "Desfazer" reenvia o lançamento anterior pelo `PUT` (guardar os valores anteriores, sem o PDF); descartar → `restaurarNota`. A ação do aviso vale enquanto ele estiver na tela (7 s).
- Estado de UI (busca, filtro, período, pedido aberto e qual diálogo) fica em `NotasFiscaisPage` com `useState`; a aba continua na URL.

### Regras puras (`src/components/notas/notas.ts`, com testes)
- `filtrarNotas(notas, { tipo, filtro, busca })`; a busca ignora caixa e acentos e casa documento só por dígitos (a partir de 3 dígitos).
- `idadeEmDias`, `ehAtrasada` (2 dias ou mais) e `rotuloIdade` ("hoje", "ontem", "há N dias"), por dia civil, com `hoje` injetável nos testes.
- `possivelDuplicada(nota, todas)`: mesmo e-mail (minúsculo), mesma placa (ou ambas vazias), mesmo valor, outra nota pendente a menos de 10 minutos.
- `periodoDoFiltro` (Este mês, Mês passado) reaproveitando `periodoNotas.ts`.
- `textoCopiar(nota, nome, documento)`; `resumirNotas` e ordenações seguem.
- `podeDesfazer(nota)`: `dataLancamento` preenchido e `nfseEmissaoGuid` nulo.

### Pastas (`src/components/notas/`)
```
NotasFiscaisPage/    cabeçalho, abas, busca, chips, período, diálogos, avisos
NotasList/           grade de cards + estados (substitui a tabela)
NotaCard/            card e etiquetas
LancamentoModal/     lançar e editar (mesmo formulário)
DetalheNotaModal/    detalhes + histórico
DesfazerLancamentoModal/
notas.ts, notasKeys.ts, useNotas.ts, aba.ts
```
Remover a tabela e os estilos de linha (`NotasTabela`, `NotaRow`) de `Notas.styles.ts` e `colunasVisiveis`, que deixam de existir. `NotaFiscalModal` (solicitação do cliente) não muda.

### Server vs Client
Tudo em `src/components/notas` e `ui/Chips`, `ui/ArquivoCampo`, `ui/Toast` é Client Component (estado, eventos, navegação). `src/app/(app)/notas-fiscais/page.tsx` segue Server Component com `Suspense`.

### Acesso
Sem mudança: a tela segue a regra de permissão atual; o 403 do back mostra o aviso de acesso negado e nenhuma nota. Ações herdam o mesmo acesso; 403 numa ação vira aviso no diálogo.

## Decisões técnicas e trade-offs
- **Grade de cards em vez de tabela:** é o novo layout; a ação por card pede espaço que a tabela não tem. Troca densidade por clareza no celular; a lista não pagina, então o volume é o do período.
- **Busca e filtros no front:** o back não pagina nem filtra por texto; a lista carregada basta. Se o volume crescer, pedir `?q=` e paginação.
- **Possível duplicada no front:** o back não devolve o indicador; a regra fica isolada em `possivelDuplicada` para trocar pelo campo do back sem mexer na tela.
- **"Desfazer" do aviso sem endpoint próprio:** usa as ações existentes (desfazer-lançamento, `PUT`, restaurar). Limite: o PDF anexado e o motivo reais não são restaurados; documentado no aviso de erro se falhar.
- **Multipart pela função pura:** facilita o teste do corpo e deixa o axios definir o boundary.
- **Toast com ação em vez de componente novo:** reaproveita o que já existe e mantém um só padrão de aviso.
- **Sem otimismo nas mutations:** a lista só muda após a resposta (valores financeiros); o aviso confirma depois.

## Riscos / pontos de atenção
- **Data de emissão:** o back não a marca como obrigatória; o formulário exige. Confirmar o formato (`date-time`) e o fuso: enviar data local ao meio-dia evita virar o dia anterior em UTC.
- **Nome do campo do motivo** e corpo exato de `desfazer-lancamento` não aparecem no Swagger lido; conferir no schema antes da task do serviço.
- **Dados pessoais:** documento, e-mail e nome só em tela; nunca em log, em query string nem no `console`. Nada de documento na chave do React Query.
- **Upload:** PDF até 5 MB validado antes de enviar; o proxy de desenvolvimento e o `TIMEOUT_MS` do axios precisam aceitar o envio; tratar erro 413.
- **Concorrência:** dois usuários lançando o mesmo pedido: o 400 "já lançado" atualiza a lista e avisa.
- **Lista de descartadas inexistente:** descartar só pode ser revertido pelo aviso; reforçar no texto do aviso.
- **Volume:** muitas notas na lista sem paginação podem pesar na grade; considerar `content-visibility` só se medido.
- **Testes existentes** de `NotasList`, `NotasFiscaisPage`, `notas.test.ts` e do serviço cobrem a tabela e precisam ser reescritos.

## Fora de escopo técnico
- Emissão pelo sistema (`/emissoes`), cancelamento de NFS-e, download de PDF, configuração fiscal, exportação e importação.
- Paginação e busca no servidor.
- Lista e restauração de pedidos descartados fora do aviso.
- Mudanças na solicitação do cliente (`NotaFiscalModal`, recibo, página pública).
