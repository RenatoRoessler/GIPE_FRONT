# Notas Fiscais — novo layout × backend

Fonte: protótipo `Notas fiscais Murel.html` (dados fictícios) e Swagger local (`/swagger/v1/swagger.json`), com as listas consultadas de verdade.

## O que o back já devolve

`GET /nota-fiscal/pendentes` e `GET /nota-fiscal/lancadas?dataInicio&dataFim` devolvem, por nota:
`notaFiscalId, documento, nome, email, valor, status, dataSolicitacao, dataLancamento, nfseEmissaoGuid, statusNfse, padraoNfse, numeroNfse, chaveAcesso, codigoVerificacao, dataEmissaoNfse, possuiPdf`.

Isso já cobre: valor, nome, e-mail, CPF/CNPJ, data do pedido, nº da nota, código de verificação, data de emissão, aba Pendentes/Lançadas e filtro por período (as lançadas).

Endpoints de escrita existentes: `POST /{notaFiscalId}/lancamento` (multipart: `ChaveAcesso`, `NumeroNfse`, `CodigoVerificacao`, `DataEmissao`, `Pdf`), `POST /emissoes`, `POST /emissoes/{guid}/registro-manual`, `POST /emissoes/{guid}/cancelar` (`motivo`), `GET /emissoes/{guid}/pdf`, `POST /exportar`, `POST /importacao`.

## Revalidação (22/12/2026): o back atendeu quase tudo

Conferido no Swagger e nas respostas reais.

| # | Layout | Situação | Endpoint / campo |
|---|---|---|---|
| 1 | `PLACA · serviço` | Resolvido | `placa`, `servico` na lista |
| 2 | Pago com… | Resolvido | `descricaoFormaPagamento` (e `formaPagamento`, `formaPagamentoAntecipado`) |
| 3 | Completar nome/CPF/CNPJ | Resolvido | `Nome` e `Documento` (opcionais) no `POST /{id}/lancamento` |
| 4 | Descartar e desfazer | Resolvido | `POST /{id}/descartar` e `POST /{id}/restaurar` |
| 5 | Editar lançamento | Resolvido | `PUT /{id}/lancamento` (400 se não lançado ou lançado sem NFS-e) |
| 6 | Desfazer lançamento com motivo | Resolvido | `POST /{id}/desfazer-lancamento` (400 sem motivo ou se a nota foi emitida pelo sistema) |
| 7 | Histórico | Resolvido | `GET /{id}` devolve `{ pedido, historico[] }` com `tipo, descricao, numeroNfse, motivo, responsavel, data` |
| 8 | Lançar sem PDF/chave | Resolvido | Só `NumeroNfse` é obrigatório; `ChaveAcesso`, `CodigoVerificacao` e `Pdf` são opcionais. Data de emissão: o Swagger não marca como obrigatória, confirmar o que o back faz sem ela |
| 9 | Possível duplicada | Em aberto | Sem campo; calcular no front por e-mail + placa + valor + minutos |
| 10 | Busca | Front | Sobre a lista carregada (a lista não pagina) |
| 11 | Filtros "Sem CPF/CNPJ" e "Há 2 dias ou mais" | Front | Nada |
| 12 | Copiar dados | Front | Nada |

### Pontos a verificar com o back

- **Descartadas:** `/pendentes` deve esconder as descartadas. Hoje não há lista delas; o "Desfazer" do descarte (toast) usa `/restaurar` logo após o descarte.
- **Data de emissão:** o formulário exige a data; se o back também exigir, conferir o formato (`date-time`) e o limite de data futura.
- **Número repetido:** o back devolve 400 para chave/número repetido; mapear a mensagem para o campo "Número da nota".
- **Desfazer lançamento:** só vale para lançamento manual. Notas emitidas pelo sistema (modo automático/assistido) não podem voltar a Pendente; a tela esconde a ação nesses casos (`nfseEmissaoGuid` preenchido).
- **Multipart:** lançar e editar enviam `multipart/form-data`, não JSON.

## Pontos a decidir antes de implementar

1. O protótipo só tem o fluxo manual (lançar a nota emitida no portal). O back também tem emissão automática/assistida (`/emissoes`). A tela nova mantém só o manual, ou entra o fluxo de emissão?
2. Hoje a tela é só consulta (PRD `nota-fiscal`, RF10). O layout novo escreve (lançar, editar, desfazer, descartar), então o PRD precisa ser revisado.
3. Com os endpoints prontos, não há mais necessidade de fases por dependência do back.

## Segurança

O `input.md` contém um token JWT real (exp. 2027). Recomendo revogar e remover do arquivo antes de commitar. Ele não foi copiado para nenhum outro arquivo.
