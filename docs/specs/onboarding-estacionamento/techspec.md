# Tech Spec: Primeiro acesso do estacionamento

## Referências
- PRD: ./prd.md
- Design: ./design.md

## Design
Ver `design.md`. Nenhum token novo.

## Arquitetura da solução
| Peça | Descrição |
|---|---|
| `src/app/implantacao/page.tsx` | Rota fora de `(app)`, sem o menu e sem o tour. Passo em `?passo=regras\|precos\|pagamento` |
| `src/components/implantacao/` | Tela inicial, moldura e os três passos (Client Components) |
| `useImplantacao` | Lê tabelas de preço e configuração; devolve o progresso e se o fluxo é necessário |
| Redirecionamento no app | Administrador, sem tabela e sem ter escolhido "Fazer depois", vai para `/implantacao` |
| `src/lib/permissoes.ts` | `/implantacao` restrita ao Administrador |
| `src/proxy.ts` | Rota exige sessão |

## Dados
- **Progresso, sem campo novo na API:** passo 2 feito quando a configuração já foi gravada (`alteradoEm`); passo 3 quando existe tabela; passo 4 quando há conta conectada.
- **Regras:** `PUT /Configuracao` com a configuração relida e só os quatro campos da tela alterados.
- **Tabela:** `createPreco` com descrição "Padrão", tipo Padrão, vigência a partir de hoje, categoria "Todas", os 7 dias das 00:00 às 23:59, faixas do protótipo (1, 2, 3, 4 e 6 h), diária de 12 h a R$ 50,00, adicional R$ 1,00, tolerâncias 10 e 5 min. Horas são convertidas em minutos. Validação pelos schemas de `lib/schemas/preco`.
- **Simulador:** reaproveita `estimarCobranca`, para não haver um segundo cálculo; passo de 1 minuto.
- **Pagamento:** reaproveita `useRecebimento`. A chave Recebimento Digital grava a configuração.

## Decisões técnicas e trade-offs
- Rota própria em vez de modal: o endereço retoma o passo e o voltar do navegador funciona.
- "Fazer depois" fica em `sessionStorage`, como o tour: volta no próximo acesso.
- Falha ao consultar o progresso não redireciona; o sistema segue utilizável.
- O retorno do Mercado Pago hoje cai em `/configuracoes`. Para voltar ao passo 4, o front marca em `sessionStorage` que a conexão partiu da implantação e redireciona.

## Riscos / pontos de atenção
- Se a API criar a tabela "Padrão - Sistema" no cadastro, o gatilho não dispara. Confirmar antes de implementar.
- A representação de "todos os dias, dia inteiro" precisa ser conferida com o cálculo da API na virada da meia-noite.
- Herdados da integração: caminho do `DELETE`, formato da conexão e o erro do app no Mercado Pago.

## Fora de escopo técnico
PagBank, edição de tabelas existentes e mudanças na API.
