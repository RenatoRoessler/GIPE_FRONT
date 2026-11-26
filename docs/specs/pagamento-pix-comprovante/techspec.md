# Tech Spec: Pagamento via Pix no comprovante do cliente

## Referências
- PRD: [./prd.md](./prd.md) (RF-01 a RF-09)
- Design: [./design.md](./design.md) (telas Ticket, Pix e Pago; tokens novos). A seção "Design" abaixo só referencia essa spec.
- Layout de referência: `murel-comprovante-pix.html` (Downloads do solicitante).
- Contrato do back: `docs/specs/input.md` (endpoints). Os campos das respostas **não estão no exemplo**; o que está marcado como `[A CONFIRMAR]` abaixo é suposição a validar antes das tasks de integração.

## Design
- **Telas/estados:** Ticket (atual + cartão escuro de Pix), Pagar com Pix (aguardando, copiado, expirado, erro de consulta) e Pago (confirmado, passou do horário, sem horário limite). Detalhe completo em `design.md` seções 1.1 a 1.4.
- **Reaproveitados:** `Button`, `ErrorBanner`, `QrCode`, `Logo`, `PlateDisplay`, `Skeleton`, `StatusBadge` e os estilos de `ComprovantePublico.styles.ts` (`Screen`, `Column`, `Top`, `Card`, `ExitCard`, `Actions`, `Footnote`, `Message`).
- **Novos (específicos da página, em `src/components/veiculos/ComprovantePublico/`):** `PagamentoPixCard`, `PagamentoPixTela`, `PagamentoConfirmado`, `ContagemValidade`, `PagamentoPix.styles.ts`.
- **Novo no design system:** prop `destaque` em `QrCode` (contorno `colors.success`, para o QR do "Pago").
- **Tokens a criar em `src/styles/theme.ts`** (nos dois temas, mais o tipo `ThemeColors`): `surfaceInverse`, `onSurfaceInverse`, `onSurfaceInverseMuted` (valores em `design.md` seção 3). Atualizar `theme.test.ts`.

## Arquitetura da solução

### Contrato de dados (`src/types/veiculo.ts`)

`ComprovanteCliente` ganha o campo opcional `pagamentoDigital` (ausente em empresas/respostas antigas = indisponível):

```ts
// 1 = Pendente, 2 = Pago (definido pelo back). Valores em reais.
export type PagamentoDigitalStatus = 1 | 2;

export type PagamentoDigital = {
  disponivel: boolean;
  // [A CONFIRMAR] os campos abaixo só vêm quando já existe pedido de Pix para o ticket.
  status?: PagamentoDigitalStatus | null;
  valor?: number | null;
  // Até quando o valor cobre a permanência (ISO sem fuso); null se o valor não sobe mais.
  cobreAte?: string | null;
  pagoEm?: string | null;
  idPix?: string | null;
};

// POST /Patio/comprovante/cliente/pagamento  { token }
export type PagamentoPixPedido = {
  status: PagamentoDigitalStatus;
  valor: number;
  cobreAte: string | null;
  // [A CONFIRMAR] nomes e formato: código copia e cola (BR Code) e quando o código deixa de valer.
  copiaECola: string;
  expiraEm: string;
  idPix?: string | null;
};
```

Os nomes reais dos campos são normalizados em um mapper (abaixo); o resto do app só enxerga os tipos acima, então corrigir um nome mexe em um arquivo.

### API (`src/lib/api/services/`)
- `patio.ts`: nova `solicitarPagamentoPix(token): Promise<PagamentoPixPedido>` com `api.post("/Patio/comprovante/cliente/pagamento", { token })`. Mesmo tratamento de erro do restante do arquivo: `not_found`/`validation` viram "não encontrado"; os demais sobem como `ApiError` (`rate_limited`, `server`, `network`). Distinguir "Pix indisponível" (recebimento desligado, conta desconectada) de falha técnica depende do status/mensagem do back `[A CONFIRMAR]`; até lá, 4xx de negócio viram `ApiError` com `kind: "validation"` e tela de indisponibilidade.
- `pagamentoPix.mapper.ts` (novo, ao lado de `servico.mapper.ts`): `fromPagamentoDigital(bruto)` e `fromPagamentoPixPedido(bruto)`, com `toNumber`/`toText` de `mapperUtils`, aceitando o formato do back e devolvendo os tipos acima. `consultarComprovante` aplica `fromPagamentoDigital` quando o campo vem (mesmo padrão de `comServicos`), sem alterar respostas sem o campo.
- O endpoint é público: o interceptor do `api` só adiciona `Authorization` se houver sessão; não é necessário e nada do token de `input.md` entra no código. Verificar CORS do back para a origem do front na chamada `POST`.

### Lógica de domínio (puro, testável) — `ComprovantePublico/pagamentoPix.ts`
- `diferencaRelogio(dataHoraConsulta, agoraLocal)`: usa `dataHoraConsulta` (servidor) para corrigir relógio errado do aparelho; `agoraServidor = Date.now() + diferença`.
- `segundosRestantes(expiraEm, agoraServidor)` e `estadoDoCodigo(...)`: `"valido" | "expirando" (≤ 60 s) | "expirado"`.
- `minutosAteLimite(cobreAte, agoraServidor)` para a barra e o texto de "tempo restante".
- `telaInicial(comprovante)`: `"pago"` se `pagamentoDigital.status === 2`, senão `"ticket"`.
- `intervaloDeConsultaMs(...)`: 4 s na tela Pix, 10 s com Pix pendente em outra tela, `false` sem pendência; 15 s quando o último erro foi `rate_limited`.

Datas "ISO sem fuso" seguem o tratamento já usado em `@/components/caixa/format`; o parse para cálculo fica centralizado em `pagamentoPix.ts` com teste para casos de 6 e 7 casas decimais.

### Estado e atualização (`ComprovantePublico.tsx` + `usePagamentoPix.ts`)
- Mantém **uma só query** `["comprovante", token]` (já existe). Passa a usar `refetchInterval: (query) => intervaloDeConsultaMs(...)` e `refetchIntervalInBackground: false`; `refetchOnWindowFocus` liga só enquanto há Pix pendente (consulta imediata ao voltar à aba, RF-06). Sem Pix pendente o comportamento atual (sem atualização automática) não muda.
- `usePagamentoPix(token, comprovante)` (hook novo) concentra:
  - `useMutation(solicitarPagamentoPix)` e o pedido atual em estado local (não vai para o cache nem para query keys, para não espalhar o copia e cola);
  - `tela: "ticket" | "pix" | "pago"` e `irPara(tela)`; ao `status === 2` no comprovante, vai sozinho para `"pago"`;
  - `gerarPix()` (também usado em "Gerar novo código"): chama a mutation e vai para `"pix"`; como o back devolve o mesmo Pix enquanto válido, é seguro chamar de novo (voltar do ticket, recarregar com Pix pendente).
- **Reabertura/recarga:** se o comprovante vier com `pagamentoDigital.status === 1` e não houver pedido em memória, o botão do cartão escuro continua "Pagar R$ X com Pix" e ao tocar recupera o mesmo Pix (chamada idempotente). Se vier `status === 2`, abre direto em Pago.
- **Navegação:** estado em memória; ao entrar em `"pix"` faz `history.pushState` e um listener de `popstate` volta ao Ticket (RF do `design.md` seção 4). Foco movido para o título da tela a cada troca, rolagem ao topo.
- `useAgoraServidor(intervaloMs)`: hook que devolve o "agora do servidor" atualizado a cada segundo na tela Pix e a cada 30 s em Pago; calcula pela hora de expiração, não por contador acumulado, então volta correto depois de a aba ficar em segundo plano.

### Componentes (todos Client Components; a rota `app/comprovante/[token]/page.tsx` continua Server e não muda)
| Arquivo | Papel |
|---|---|
| `PagamentoPixCard.tsx` | Cartão escuro do ticket. Props: `valor`, `cobreAte`, `gerando`, `erro`, `onPagar`. Renderizado só com `pagamentoDigital.disponivel`. Mostra aviso de indisponibilidade quando `gerarPix` falha por regra de negócio. |
| `PagamentoPixTela.tsx` | Tela 2: barra de topo (voltar), valor, `ContagemValidade`, copia e cola, botão copiar, `QrCode` (valor = `copiaECola`), cartão de status (`role="status"`). Estado "expirado" troca o botão para "Gerar novo código". |
| `ContagemValidade.tsx` | `mm:ss` em mono; anuncia por minuto via região `aria-live` separada do texto visual. |
| `PagamentoConfirmado.tsx` | Tela 3: sucesso, barra de tempo restante, `QrCode destaque` com o token do ticket, recibo (`dl`), aviso de diferença, "Ver ticket". |
| `PagamentoPix.styles.ts` | Estilos das peças acima usando só tokens do tema. |

Em `ComprovantePublico.tsx`, `Comprovante` passa a renderizar uma das três telas conforme `tela`; o ticket atual segue como está, ganhando o `PagamentoPixCard` entre o cartão de dados e as ações, e o selo "Pago" quando `status === 2` (RF-09).

### Copiar código
`navigator.clipboard.writeText` dentro de `try/catch`; em falha, seleciona o texto do bloco (`Selection API`) e mostra "Selecione e copie o código". Confirmação "Código copiado" por 2,5 s anunciada via `aria-live`. Sem dependência nova.

### QR do Pix
Gerado no cliente a partir do copia e cola com o `QrCode` existente (`qrcode.react`, já no projeto). Como o BR Code é longo, `QrCode` ganha `level` opcional (padrão continua `"M"`) e o QR do Pix usa 180px com margem de silêncio atual (4 módulos). Se o back também devolver imagem do QR, ela **não** é usada em v1 (um caminho só, sem depender de formato de imagem).

### Testes (Vitest + Testing Library, colados ao código como no restante)
- `pagamentoPix.test.ts`: relógio, estados do código, intervalos, parse de datas.
- `pagamentoPix.mapper.test.ts` e `patio.test.ts`: mapeamento e `solicitarPagamentoPix` (sucesso, `not_found`, `rate_limited`).
- `ComprovantePublico.test.tsx` (ampliado, com timers falsos): sem `pagamentoDigital` não mostra o bloco nem chama o POST (RF-01); clique gera o Pix e mostra a tela; polling vira "Pago" sozinho (RF-06/07); expiração e novo código (RF-05); erro ao gerar e Pix indisponível (RF-08); reabertura já paga (RF-07/09); copiar código com sucesso e com falha.
- `QrCode` (destaque e `level`) e `theme.test.ts` (novos tokens nos dois temas, contraste de `onSurfaceInverse(Muted)` sobre `surfaceInverse`).

## Decisões e trade-offs
- **Uma query, não duas:** o status vem do mesmo `GET /Patio/comprovante/cliente` (bloco `pagamentoDigital`), como o back descreve; evita sincronizar duas fontes e reaproveita o cache e o tratamento de erro da página.
- **Pedido de Pix só em estado local:** o copia e cola não vai para cache, URL nem log; por ser idempotente no back, recuperar o Pix é chamar o POST de novo, sem persistir nada no aparelho.
- **Relógio do servidor:** o aparelho pode estar adiantado ou atrasado; a contagem usa `dataHoraConsulta` como referência para não expirar o código antes da hora.
- **Telas em estado, não em rotas:** mantém um único token/rota pública e evita novas rotas no `proxy.ts` (que já libera `/comprovante/*`); o custo é gerenciar histórico e foco à mão, concentrado no hook.
- **Sem abstração de "gateway de pagamento":** o front fala só com o endpoint do Murel; Mercado Pago/PagBank é problema do back.
- **Tokens novos em vez de cor fixa** para o cartão escuro, para funcionar nos dois temas e passar na revisão de design.
- **"Baixar recibo" fora da v1:** o PDF atual (`reciboPdf`) é do comprovante de entrada; reaproveitá-lo para o pagamento depende de campos que ainda não existem. A tela de Pago esconde a ação e "Ver ticket" ocupa a largura (previsto no `design.md`).

## Riscos / pontos de atenção
- **Contrato do back incompleto** (nomes dos campos do bloco e da resposta; formato da validade; como o back diferencia "indisponível" de erro): é o maior risco. Mitigação: tipos e mapper isolados; confirmar antes de implementar as tasks de integração.
- **CORS e rate limit** do endpoint público: o POST parte do navegador do cliente; confirmar origem permitida. O polling usa 4 s/10 s com recuo para 15 s em `rate_limited`; valores configuráveis por constante, sem erro visível ao cliente.
- **`history.pushState` no App Router:** este projeto usa uma versão do Next.js com mudanças (ver `AGENTS.md`). Antes de implementar, ler o guia de navegação em `node_modules/next/dist/docs/` e confirmar que `pushState`/`popstate` convivem com o roteador; plano B: tratar o botão voltar só com o botão da tela (sem histórico).
- **Aba em segundo plano / bateria:** `refetchIntervalInBackground: false` e contagem calculada por hora absoluta; a tela Pix não usa `useWakeLock`.
- **Pagamento confirmado depois da expiração do código ou do ticket:** o front só reflete o que o comprovante devolve; se o back responder "não encontrado" depois de pago, o cliente perde a tela de Pago. Combinar com o back que o ticket pago continue consultável.
- **Valor divergente:** o botão mostra o `valorAtual` até existir pedido e depois o `valor` do pedido; testar a transição para não mostrar dois valores diferentes na mesma tela.
- **Operador logado abrindo a página:** o interceptor anexa o Bearer da sessão; inofensivo para endpoint público, mas confirmar que o back não o rejeita.
- **Token de acesso em `input.md`:** não copiar para código, testes ou mocks; usar tokens fictícios (ex.: `AB12CD34`).

## Fora de escopo técnico
- Webhooks/SSE ou WebSocket para confirmação (v1 usa polling).
- Pix na consulta por placa (`ConsultaTicketPublica`) e no ticket do operador (`ComprovanteDigital`).
- PDF/recibo do pagamento Pix, botão de WhatsApp, estorno ou cancelamento de Pix.
- Configuração do recebimento digital da empresa e qualquer cálculo de valor no front.
- Modo offline ou persistência do pedido no aparelho.
