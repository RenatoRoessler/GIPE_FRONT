# Tech Spec: Gorjeta Digital no Recibo da Saída

## Referências
- PRD: ./prd.md
- Design: ./design.md (e a seção "Design" abaixo, que só aponta para ele)
- Contrato do back (Swagger local, 2026-12-12): `GET /Patio/recibo/cliente` (bloco `gorjeta`), `POST /Gorjeta/cliente`, `PUT /Configuracao` (`gorjetaDigital`). `GET /Gorjeta` e `PUT /Gorjeta/repasse` ficam fora do escopo.

## Design
- Telas/estados: os de `design.md`. Recibo com bloco de gorjeta (escolha, "Outro", gerando, pendente, expirado, sem conta, erro, paga, oculto), tela "Gorjeta por Pix" e a seção "Gorjeta" em Configurações.
- Componentes do design system reaproveitados: `QuickAmountChips`, `CampoValor`, `Switch` (via `SwitchField`), `Button`, `InlineNotice`, `ErrorBanner`, `QrCode`, `StatusBadge`, `Skeleton`; tela de Pix e contagem de validade de `ComprovantePublico` (`PagamentoPixTela`, `ContagemValidade`).
- Componentes novos: `GorjetaRecibo` e `GorjetaConfirmada` em `src/components/veiculos/ReciboPublico/`. Nenhum componente novo em `src/components/ui`.
- Tokens: nenhum novo. Só os listados na seção 3 do `design.md`.

## Arquitetura da solução

### Achados que mudam o plano
1. **A3 já está corrigido.** `toConfiguracaoPayload` envia `gorjetaDigital` e `ConfiguracaoEntradaForm` já repassa `initial.gorjetaDigital` no `PUT`; `useLigarRecebimento`/`useDesconectar` releem a configuração antes de gravar. O RF11 deixa de ser correção e passa a ser **cobertura de teste** mais a edição do campo no formulário.
2. **O recibo não devolve o Pix.** `GET /Patio/recibo/cliente` traz só `gorjetaId`, `valor` e `status` da gorjeta escolhida; `pixCopiaCola` e `pixExpiracao` vêm só do `POST /Gorjeta/cliente`. Para o RF6 ("recarregar e ver o mesmo Pix"), o front repete o `POST` com o mesmo valor: o back devolve a mesma gorjeta e o mesmo Pix (documentado no Swagger). O Pix, como no ticket, fica só em memória.
3. **Sem relógio do servidor no recibo** (o comprovante tem `dataHoraConsulta`, o recibo não). A contagem de validade usa o relógio do aparelho (diferença zero). Ver riscos.

### Tipos (`src/types`)
- `veiculo.ts`: acrescentar `gorjeta?: GorjetaRecibo | null` em `ReciboCliente`.
  ```ts
  export type GorjetaStatus = 1 | 2; // 1 Pendente, 2 Paga
  export type GorjetaRecibo = {
    operador: string;        // primeiro nome de quem deu a saída
    sugestoes: number[];     // padrão 1, 2 e 5; o front soma "Outro"
    valorMinimo: number;
    valorMaximo: number;
    disponivel: boolean;     // dentro do prazo e sem gorjeta paga
    gorjetaId: number | null;
    valor: number | null;
    status: GorjetaStatus | null;
  };
  // Resposta do POST: reaproveita PagamentoPixPedido (cobreAte = null, idPix = null) para alimentar a tela de Pix.
  export type GorjetaEscolhida = { gorjetaId: number | null; pedido: PagamentoPixPedido | null };
  ```
- `pedido` nulo = sem conta de recebimento conectada (`pixCopiaCola` nulo).

### Serviço e mapeadores (`src/lib/api/services`)
| Arquivo | Mudança |
|---|---|
| `gorjeta.mapper.ts` (novo) | `fromGorjetaRecibo(bruto)`: defensivo (campos ausentes viram padrão seguro: `sugestoes` vazias cai em `[1, 2, 5]`, `disponivel` só `true` literal, status só 1 ou 2). `fromGorjetaEscolhida(bruto)`: lê `pixCopiaCola`/`pixExpiracao` pelos mesmos nomes do Pix do ticket; se vier um sem o outro, trata como resposta inválida (`ApiError("server")`). |
| `gorjeta.ts` (novo) | `escolherGorjeta(token, valor)` → `POST /Gorjeta/cliente { token, valor }`. 404 → `not_found`; 400 → sobe como `validation` (a tela distingue de rede/429). |
| `patio.ts` | `consultarRecibo` passa a aplicar `fromGorjetaRecibo(data.gorjeta)` sobre a resposta (hoje devolve o corpo cru). |
| `configuracao.*` | Sem mudança de contrato. Acrescentar teste de que `gorjetaDigital: true` ida e volta. |

Valores em reais, arredondados em 2 casas antes de enviar (`Math.round(v * 100) / 100`), como `valorDoRecibo`.

### Componentes (`src/components/veiculos`)
Todos Client Components (estado, consulta periódica, clipboard). A rota `src/app/recibo/[token]/page.tsx` continua Server Component, sem mudança.

| Arquivo | Mudança |
|---|---|
| `ReciboPublico/GorjetaRecibo.tsx` (+ `.styles.ts`) | Bloco do design 1.1: chips, "Outro", botão, avisos e estados. Recebe `gorjeta`, `token` e callbacks; não busca dados. |
| `ReciboPublico/GorjetaConfirmada.tsx` | Estado "Paga": cartão claro com selo de sucesso. Pode ser parte do mesmo arquivo se ficar pequeno. |
| `ReciboPublico/useGorjeta.ts` | Estado da gorjeta no recibo: `tela` (`"recibo"` \| `"pix"`), `pedido` (só em memória), `gerando`, `erro` (`"indisponivel"` \| `"limite"` \| `"falha"` \| `"sem-conta"`), `escolher(valor)`, `voltar()`. Mutation de `escolherGorjeta`; entrada no histórico (`pushState`) ao abrir a tela de Pix e `popstate` para voltar, no mesmo padrão de `usePagamentoPix`. |
| `ReciboPublico/gorjeta.ts` | Funções puras: `valorValido(texto, min, max)`, `opcoesDeValor(sugestoes)` (monta as opções dos chips + "Outro"), `intervaloDeConsultaGorjetaMs({ pendente, limitado, naTelaPix })`. Reaproveita as constantes `CONSULTA_*` de `ComprovantePublico/pagamentoPix.ts`. |
| `ReciboPublico/ReciboPublico.tsx` | Renderiza `GorjetaRecibo` entre `Slip` e `ReciboActions`; quando `tela === "pix"`, renderiza `GorjetaPixTela` no lugar do recibo (como o comprovante faz com o Pix). `useQuery` do recibo ganha `refetchInterval` enquanto `gorjeta.status === 1` e `refetchOnWindowFocus` no mesmo caso. Quando o status vira 2, volta para `"recibo"` e rola ao topo. |
| `ComprovantePublico/PagamentoPixTela.tsx` | **Extração mínima:** novas props opcionais `titulo` (padrão "Pagar com Pix"), `rotulo` (padrão `empresa`), `legenda` (nó; padrão a de hoje com placa e "saída liberada até"), `rotuloVoltar` (padrão "Voltar ao ticket") e `expiradoAcao`. Sem as props, a renderização atual não muda. A gorjeta passa as suas e é exportada como `GorjetaPixTela` apenas como invólucro fino (não duplica estilos). |
| `ReciboPublico/ReciboPublico.styles.ts` | `@media print { display: none }` para o bloco de gorjeta e a tela de Pix. |
| `ReciboPublico/reciboSaidaPdf.ts` | Sem mudança (o PDF não inclui a gorjeta); teste garante isso. |

### Configurações
| Arquivo | Mudança |
|---|---|
| `ConfiguracaoEntradaForm.tsx` | `Valores` ganha `gorjetaDigital`; `gravada`, `alterado` e `onSubmit` passam a usar o valor do formulário (deixa de copiar `initial.gorjetaDigital`). Nova constante `OPCAO_GORJETA_DIGITAL` e `Fieldset` "Gorjeta" depois de "Recebimento" (design seção 2). Nova prop opcional `semContaConectada?: boolean` para o `InlineNotice`. |
| `ConfiguracoesPage.tsx` | Calcula `semContaConectada` a partir de `useConexao` (só para quem `podeConectar`; sem permissão a consulta não roda e o aviso não aparece) e passa ao formulário. |
| `useRecebimento.ts` | `useConexao` ganha parâmetro `habilitada = true` (`enabled`); sem ele, a página chamaria a API proibida para perfis sem a área. |

Tipos de `configuracao.ts` só trocam o comentário de `gorjetaDigital` ("Sem tela ainda: só é preservada" deixa de valer).

## Fluxo
1. Recibo carrega → `gorjeta` mapeada. Oculta se `null` ou (`disponivel: false` e sem gorjeta).
2. Cliente escolhe chip ou "Outro" válido → `escolher(valor)` → `POST /Gorjeta/cliente`.
3. Resposta com Pix → `pedido` em memória, `tela = "pix"`. Resposta sem Pix → aviso "sem conta" no bloco, chips continuam ativos.
4. Na tela de Pix, a consulta do recibo corre a cada 4 s (10 s fora da tela, 15 s sob 429) até `gorjeta.status === 2`.
5. Paga → volta ao recibo com `GorjetaConfirmada` e anúncio `role="status"`.
6. Recarregar com status 1 → bloco "pendente": "Continuar pagando" repete o `POST` com o `valor` guardado; "Escolher outro valor" volta aos chips.

## Decisões e trade-offs
- **Repetir o POST em vez de guardar o Pix.** O recibo não traz o código e ele não deve ir para URL, cache ou armazenamento. O back garante idempotência por valor, então repetir é seguro e simples.
- **Hook próprio (`useGorjeta`) em vez de generalizar `usePagamentoPix`.** O fluxo do ticket tem regras que a gorjeta não tem (cobertura de valor, tela "pago", `liberarHistorico` para abrir recibo). Generalizar agora criaria parâmetros demais; o que se repete é só o padrão de histórico (uns 15 linhas). Se uma terceira tela de Pix aparecer, vale extrair.
- **Extrair só a apresentação do Pix** (`PagamentoPixTela` por props) porque é onde há ganho real (QR, copiar, validade, acessibilidade já testados) e o risco é baixo com props opcionais.
- **Consulta do recibo, não do `POST`,** para detectar o pagamento: é o que o Swagger manda ("o front consulta o recibo até o status virar 2").
- **Sem biblioteca nova.** TanStack Query, `QuickAmountChips` e `CampoValor` cobrem tudo.
- **Mapeador defensivo** porque o Swagger não traz schema de resposta; nomes de campo da resposta do `POST` estão marcados `[A CONFIRMAR]` nos comentários, como nos mapeadores vizinhos.

## Testes (Vitest + Testing Library, como os vizinhos)
- `gorjeta.mapper.test.ts`, `gorjeta.test.ts` (400/404/429, sem Pix), `patio.test.ts` (recibo com e sem `gorjeta`).
- `gorjeta.test.ts` (funções puras): faixa de valor, arredondamento, intervalo.
- `ReciboPublico.gorjeta.test.tsx`: oculto; escolha por chip e por "Outro" (limites); gerando; sem conta; erro 400/429/rede; pendente e "Continuar pagando"; expirado; paga ao mudar o status; prazo encerrado.
- `PagamentoPixTela.test.tsx`: continua passando sem props novas e aceita as novas.
- `ConfiguracaoEntradaForm.test.tsx`: liga/desliga a gorjeta e envia `gorjetaDigital`; salvar outras opções preserva o valor; aviso de conta não conectada; modo somente leitura.
- `useRecebimento` / `ConfiguracoesPage`: `useConexao` não roda sem permissão.
- `reciboSaidaPdf.test.ts`: o PDF não menciona gorjeta.

## Riscos / pontos de atenção
- **Formato da resposta do `POST`** não está no Swagger (sem schema). Validar com uma resposta real antes de fechar o mapeador; falha vira "indisponível", nunca tela quebrada.
- **Relógio do aparelho errado** pode expirar o código antes ou depois da hora. Mitigação: ao expirar, o botão "Gerar novo código" repete o `POST` e o back decide; o `GET /Patio/recibo/cliente` não traz hora do servidor. Pedir ao back `dataHoraConsulta` no recibo é a correção de fundo.
- **429:** o recibo tem rate limit por IP; polling a 4 s é o mesmo ritmo do ticket. Em 429, desacelera para 15 s sem derrubar a tela.
- **Duplo clique/recarga:** protegido pelo botão desabilitado e pela idempotência do back.
- **Gorjeta ligada sem conta conectada:** o cliente vê o bloco, mas não consegue pagar. Mitigação: aviso na seção de Configurações; o recibo mostra mensagem neutra. Decidir com o produto se o back deveria esconder o bloco nesse caso.
- **Perfis:** `AREA.Configuracoes` já controla edição; o PRD deixa em aberto quais perfis ligam a gorjeta. Segue a permissão da tela.
- **Acessibilidade:** manter foco no título da tela de Pix, anúncios em `role="status"` e erro de campo ligado por `aria-describedby`.

## Fora de escopo técnico
- Listagem de gorjetas (`GET /Gorjeta`), repasse (`PUT /Gorjeta/repasse`) e qualquer tela administrativa.
- Webhooks e conferência de pagamento (são do back).
- Notificação ao operador e comprovante por e-mail.
- Persistir o Pix ou o valor escolhido no aparelho.
- Generalizar `usePagamentoPix` para as duas features.
