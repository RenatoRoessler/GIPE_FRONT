# Diferenças entre o Swagger da API e o que o front usa

Data da análise: 01/12/2026. Fonte: `GET /swagger/v1/swagger.json` da API (GIPE API v1, 164 operações em 141 caminhos), lido pelo túnel SSH em `localhost:5000`. Comparado com `src/lib/api/services/*`, `src/types/*` e `src/lib/schemas/*`.

## Como foi feito e o que não foi verificado

- **Caminho + método:** todas as chamadas do front foram cruzadas com o Swagger (sem diferenciar maiúsculas, sem o prefixo `/api/v1`).
- **Parâmetros de consulta e campos do corpo da requisição:** comparados com os schemas do Swagger e com o que os mapeadores enviam.
- **Descrições das operações:** lidas por inteiro para achar regras que o front trata de outro jeito.
- **Não verificado:** o formato das **respostas**. O Swagger não define schemas de resposta (só texto na descrição), então os campos lidos pelos mapeadores não puderam ser conferidos de forma automática. A seção D lista o que dá para confirmar só com a API real.

## Resultado em uma linha

Todos os endpoints chamados pelo front existem no Swagger com o mesmo método e caminho (a única exceção, `GET /health`, só está no arquivo de exemplo `health.example.ts`, que não é usado). Os nomes dos parâmetros de consulta também batem. As diferenças estão nas **regras e nos campos**, listadas abaixo.

## A. Diferenças que podem causar erro ou perda de dado (corrigir)

| # | Onde no front | O que o Swagger diz | O que o front faz | Efeito provável |
|---|---|---|---|---|
| A1 | `src/lib/prisma.ts` (`PRISMA_MAX = 999`) | `prisma` vai de **1 a 255**, único entre os veículos no pátio (`POST /Patio/entrada`, `PUT /Patio/{id}/prisma`, entrada pela conferência) | Aceita de 1 a 999 | Um prisma de 256 a 999 passa na tela e a API recusa com 400 |
| A2 | `atualizarPrisma` em `services/patio.ts` | Para remover o prisma, envie `null` | Envia `0` ("0 significa sem prisma") | `0` fica fora de 1 a 255; a remoção do prisma deve falhar com 400 |
| A3 | `toConfiguracaoPayload` em `configuracao.mapper.ts` | `PUT /Configuracao` **grava todos os campos**; não enviados viram `false`. Campos: `modelo`, `cor`, `prisma`, `entradaDiretoCamera`, `servicos`, `gorjetaDigital`, `recebimentoDigital` | Não envia `gorjetaDigital` | Salvar a configuração desliga a gorjeta digital, se ela estiver ligada |
| A4 | `empresa.mapper.ts` (`PUT /Empresa`, `POST /Empresa/adicionar`, `POST /Adesao`) | `EmpresaRequestDto` tem `valorTrocoPadrao` | Não envia | Se a API trata o campo ausente como zero, editar a empresa apaga o troco padrão. A descrição não diz o que acontece; confirmar com o back |
| A5 | `src/lib/api/errors.ts` | Empresa com acesso **bloqueado** recebe **402** com `codigo: ASSINATURA_BLOQUEADA` em todas as rotas, menos saída do pátio, caixa e permissões (`GET /assinatura/situacao`) | Não trata 402 (cai em "unknown") | O usuário de uma empresa bloqueada vê "Ocorreu um erro inesperado" em cada tela, sem aviso de regularização |

## B. Contrato agora confirmado: dá para simplificar o front

| # | Item | Situação |
|---|---|---|
| B1 | `GET /Patio/saida` aceita `token`, `codigoTicket` e `prisma`, além de `placa` e `sequencial` | O front só envia `placa` e `sequencial`. A leitura do QR faz uma chamada extra (`resolverBuscaPorToken` consulta o comprovante público para obter a placa). Pode usar `?token=` direto e remover o comentário `[A CONFIRMAR]` em `patio.ts`. O front também não oferece busca por ticket físico nem por prisma, que a API aceita |
| B2 | `PUT /Patio/{id}/prisma`, `PUT /Fatura/{id}/pagar` e `PUT /Fatura/{id}/cancelar` | Verbo PUT confirmado. Pode remover os `[A CONFIRMAR]` de `patio.ts` e `fatura.ts` |
| B3 | Paginação | Máximo 100 por página em todas as listas. O front usa 20 e 50, dentro do limite |
| B4 | `GET /Financeiro/fluxo` | `dataInicio` e `dataFim` obrigatórias e até 366 dias. `FluxoCaixa.tsx` já usa `MAX_DIAS = 366` |
| B5 | Outros `[A CONFIRMAR]` com resposta no Swagger | Nomes de campos de `GET /Patio` (`prisma`, `quadroChaves`), do comprovante (`servicos`, `livreAte`, `proximaFaixa`, `pagamentoDigital`), do recibo (`tokenRecibo`, `notaFiscalSolicitada`) e de `POST /Patio/{id}/saida` (`valorPagoTotal`, `convenio`) agora estão descritos no texto do Swagger. Vale revisar `src/types/veiculo.ts`, `saida.ts` e `patio.ts` contra essas descrições |

## C. Endpoints do Swagger que o front não usa

Do lado do estacionamento (relevantes para o produto):

| Endpoint | O que faz | Observação |
|---|---|---|
| `POST /Patio/{idPatio}/pagamento-antecipado` | Operador recebe antes da saída; `GET /Patio/saida` já devolve `valorAntecipado` | O front só mostra o antecipado vindo do Pix do cliente |
| `PUT /Patio/{idPatio}/entrada` | Troca o ticket (`codigoTicket`) de um veículo no pátio | Sem tela equivalente |
| `GET /Patio/saida/{placa}/comprovante` | Comprovante da última saída paga, pela placa | Sem tela equivalente |
| `GET /Patio/{idPatio}/entrada/comprovante` | Dados do comprovante de entrada, com `comprovanteAcessadoEm` | O front monta o comprovante com a resposta da entrada |
| `GET /Patio/comprovante/cliente/estacionamento` | Dados do estacionamento para a tela do QR fixo da guarita | A rota `/ticket/[empresaGuid]` não chama; consulta só pela placa |
| `GET /Permissao`, `/Permissao/perfil`, `/Permissao/perfil/{id}/modulos`, `/Permissao/usuario/{id}/modulos` (GET e PUT) | Permissões por módulo, por perfil e por usuário, com ajuste da empresa | O front decide o acesso só pelo perfil do token (`src/lib/permissoes.ts`); ajustes de módulo feitos no back não valem nas telas |
| `GET /assinatura/situacao` | Situação do acesso (Liberado, Carência, Bloqueado) e cobranças em aberto | Sem tela de regularização (ver A5) |
| `POST /Mensalista/{id}/reativar` | Reativa mensalista inativo e gera nova cobrança | Pelo Swagger, mensalista inativo sem cobrança pendente precisa dele antes do pagamento. O front não tem o passo |
| `POST /Usuario/{id}/resetar-senha` | Gera senha temporária e envia por e-mail | Sem botão em Usuários |
| `GET /Rotatividade/simular` | Simula o valor de uma permanência | Sem uso na tela de preços |
| `GET /Convenio/fatura` e `GET /Convenio/fatura/{guid}` | Faturas vistas pela conveniada | O front só tem as faturas do lado do estacionamento |
| `GET /conferencia-patio/{id}` | Uma conferência pelo id | O front usa `aberta` e `resumo` |
| `GET /Gorjeta`, `POST /Gorjeta/cliente`, `PUT /Gorjeta/repasse` e o webhook | Gorjeta digital ao operador pelo recibo | Módulo inteiro ausente. O recibo público traz o bloco `gorjeta` e a configuração tem `gorjetaDigital` (ver A3) |
| `GET/POST/DELETE /Recebimento/conexao*` e callback OAuth | Conexão da conta Mercado Pago / PagBank para receber o Pix | Sem tela de conexão. O Pix do cliente depende disso |

Do lado administrativo da Murel (`/admin/*`: auditoria, autenticação 2FA, cobranças, dashboard, empresas, assinatura, financeiro, prospecção, trials): 34 operações, sem relação com este front. Webhooks (`/Patio/pagamento/webhook/...`, `/Gorjeta/webhook/...`) são chamados pelo provedor, não pelo front.

## D. O que só dá para confirmar com a API real

- **Formato das respostas.** O Swagger não traz schemas de resposta, então os mapeadores (`*.mapper.ts`) foram escritos a partir do texto das descrições. Para validar de verdade, compare uma resposta real de cada endpoint com os tipos em `src/types/*`.
- **Comportamento de campo ausente em PUT** (A4): a API trata como "manter" ou como "zerar"?
- **Códigos de erro estruturados.** Vários `[A CONFIRMAR]` (nome já usado em categoria, tipo de mensalista, nota já solicitada) dependem de a API devolver um código de erro em vez de só texto em 400.
- **Sequencial.** O Swagger diz que o `sequencial` vai de 1999 a 9999; o front não valida esse intervalo na busca por sequencial. Provavelmente não é problema, mas vale confirmar.

## Ordem sugerida de correção

1. A3 (desliga a gorjeta ao salvar a configuração) e A1/A2 (prisma): correções pequenas e de risco real.
2. A5 (402 de assinatura bloqueada): afeta qualquer empresa que fique inadimplente.
3. A4: confirmar com o back antes de mexer.
4. B1 e B2: simplificação, sem mudar comportamento visível.
5. Seção C: decidir com o produto quais endpoints viram tela (gorjeta, pagamento antecipado pelo operador, permissões por módulo e reativar mensalista são os de maior impacto).
