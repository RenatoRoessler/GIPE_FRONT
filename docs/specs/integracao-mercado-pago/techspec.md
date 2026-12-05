# Tech Spec: Integração com Mercado Pago

## Referências
- PRD: ./prd.md
- Design: ./design.md

## Design
Seção `RecebimentoOnline` em Configurações, com os componentes e estados de `design.md`. Nenhum token novo.

## Arquitetura da solução
Todas as peças novas são Client Components.

| Arquivo | Mudança |
|---|---|
| `src/types/recebimento.ts` | `PROVEDOR = { MercadoPago: 1, PagBank: 2 }`; `ConexaoRecebimento { conectado, provedor, provedoresDisponiveis }` |
| `src/lib/api/services/recebimento.ts` e `.mapper.ts` | `getConexao()` (`GET /Recebimento/conexao`) e `iniciarConexao(provedor)` (`POST /Recebimento/conexao/{provedor}`, devolve `urlAutorizacao`) |
| `src/components/configuracoes/useRecebimento.ts` | Query da conexão e mutation de início |
| `src/components/configuracoes/RecebimentoOnline/` | Seção, estilos, modal de retorno e testes |
| `src/components/configuracoes/ConfiguracoesPage/` | Renderiza a seção abaixo do formulário |
| `src/lib/permissoes.ts` | Nova área `Recebimento: [Administrador]` |
| `src/components/layout/RedirecionarInicio` | Com `?recebimento=` na raiz, vai para `/configuracoes` mantendo os parâmetros |
| `src/types/configuracao.ts`, `configuracao.mapper.ts` | Incluir `gorjetaDigital` na leitura e no `PUT` |
| `ConfiguracaoEntradaForm` | Preservar `gorjetaDigital` e refletir o `recebimentoDigital` ligado pela conexão |

## Fluxo
1. "Conectar" chama `iniciarConexao(1)` e faz `window.location.assign(urlAutorizacao)`. Só aceitar URL `https`. O botão fica desabilitado até a navegação.
2. A API volta com `?recebimento=conectado&provedor=1` ou `?recebimento=erro`, na raiz ou em `/configuracoes`.
3. Em Configurações, o parâmetro é lido uma vez e removido com `router.replace("/configuracoes")`.
4. Com `conectado`, consultar `getConexao()` novamente. O parâmetro sozinho não prova a conexão (qualquer um pode digitar a URL).
5. Confirmada a conexão, buscar a configuração atual e, se `recebimentoDigital` estiver desligado, gravar a configuração inteira com ele ligado. Depois, abrir o popup.
6. Se o `PUT` falhar, o popup mostra o aviso e repete só o passo 5.

## Decisões técnicas e trade-offs
- **Desconexão:** desliga o `recebimentoDigital` e depois chama `DELETE /Recebimento/conexao` (caminho a confirmar no Swagger).
- **O front liga o `recebimentoDigital`:** o Swagger não diz que o callback o faz. Se o back passar a fazer, o passo 5 vira só leitura.
- **Releitura antes do `PUT`:** ele grava todos os campos; usar cache antigo poderia desfazer uma alteração de outro usuário.
- **`gorjetaDigital` entra nesta entrega:** sem isso, o passo 5 desligaria a gorjeta (item A3 de `docs/diferencas-swagger.md`).
- **Formulário:** hoje `ConfiguracaoEntradaForm` copia os valores iniciais uma única vez. Depois do passo 5 ele precisa ser atualizado, senão o próximo Salvar desligaria o recebimento online.

## Riscos / pontos de atenção
- O formato da resposta de `GET /Recebimento/conexao` não tem schema no Swagger: conferir numa resposta real, em especial `provedoresDisponiveis` (números ou nomes).
- Se `Recebimento:UrlRetornoFront` apontar para outra rota, o retorno não é tratado.
- Voltar de um site externo depende de o cookie de sessão ser enviado nessa navegação; sem ele, o usuário cai no login e perde o aviso.
- A área `Recebimento` é fixa por perfil no front; uma liberação por módulo no back não aparece na tela.
- O fluxo completo só pode ser validado com a API real e uma conta de teste do Mercado Pago.

## Fora de escopo técnico
PagBank e alterações no pagamento pelo ticket digital.
