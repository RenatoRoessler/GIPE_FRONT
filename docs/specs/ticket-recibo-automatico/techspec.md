# Tech Spec: Recibo automático no ticket digital

## Referências
- PRD: [./prd.md](./prd.md) (RF1 a RF9)
- Design: [./design.md](./design.md) (tela "Saída registrada"; transição para o recibo). A seção "Design" abaixo só referencia essa spec.
- Contrato do back: `docs/specs/input.md` (endpoint de situação). Recibo público existente: `docs/specs/recibo-publico/`. Comprovante e Pix: `docs/specs/pagamento-pix-comprovante/`.

## Design
- **Telas/estados:** nenhuma mudança com o veículo no pátio; ida ao recibo (sem tela própria, só o carregamento atual); tela "Saída registrada" (`design.md` 1.1).
- **Reaproveitados:** `Logo`, `PlateDisplay`, `Skeleton`, `Carregando` e estilos de `ComprovantePublico.styles.ts` (`Screen`, `Column`, `Top`, `Eyebrow`, `Company`, `Card`, `Message`), `formatTime` de `caixa/format`.
- **Novo (específico da página, em `src/components/veiculos/ComprovantePublico/`):** `SaidaRegistrada.tsx` (e estilos em `SaidaRegistrada.styles.ts` ou no `PagamentoPix.styles.ts`, se o selo de check for compartilhado com `SeloPago`).
- **Design system / tokens:** nenhum componente nem token novo.

## Arquitetura da solução

### Contrato de dados (`src/types/veiculo.ts`)

```ts
// GET /Patio/comprovante/cliente/situacao?token=...  (público)
// 1 = veículo no pátio; 2 = saída registrada (definido pelo back).
export type SituacaoComprovante = {
  situacao: 1 | 2;
  // Presente só com saída com valor; nulo na saída sem valor (tolerância, mensalista, convênio).
  tokenRecibo: string | null;
  // ISO sem fuso. [A CONFIRMAR] se vem preenchido também com situacao 1 (é ignorado nesse caso).
  dataHoraSaida: string | null;
};
```

`[A CONFIRMAR com o back]` nomes `situacao`, `tokenRecibo` e `dataHoraSaida` (vêm do `input.md`, sem exemplo de resposta). Um mapper pequeno normaliza (`toNumber`/`toText` de `mapperUtils`), então corrigir um nome mexe em um lugar. Situação desconhecida (diferente de 1 e 2) é tratada como "no pátio" (não muda a tela).

### API (`src/lib/api/services/patio.ts`)
- `consultarSituacaoComprovante(token): Promise<SituacaoComprovante>` com `api.get("/Patio/comprovante/cliente/situacao", { params: { token } })`, mapeando a resposta.
- Erros: segue o padrão do arquivo, `not_found` e `validation` viram `ApiError("not_found")` (o chamador para de consultar). `rate_limited` e os demais sobem como estão; quem chama os ignora.
- Endpoint público: sem `Authorization`; verificar CORS do GET para a origem do front (como já feito para o Pix).

### Lógica pura (testável) — `ComprovantePublico/situacaoSaida.ts`
Sem React, sem timers.
- Constantes: `INTERVALO_INICIAL_MS = 5_000`, `INTERVALO_MEDIO_MS = 15_000`, `INTERVALO_LONGO_MS = 30_000`, `FIM_FASE_INICIAL_MS = 120_000`, `FIM_FASE_MEDIA_MS = 300_000`, `OCIOSIDADE_MAX_MS = 600_000`.
- `intervaloDaSituacao(decorridoMs)`: `< 2 min → 5 s`, `< 5 min → 15 s`, senão `30 s`. `decorridoMs` é o tempo desde o último "início de ritmo".
- `estaOcioso(agoraMs, ultimaInteracaoMs)`: `agora − ultima ≥ 10 min`.
- `desfechoDaSituacao(res)`: devolve `null` (no pátio) | `{ tipo: "recibo", tokenRecibo }` | `{ tipo: "sem-valor", dataHoraSaida }`. `situacao 2` com `tokenRecibo` não vazio é recibo; com nulo ou vazio é sem valor.
- `caminhoDoRecibo(token)`: `/recibo/${token}` (a rota existente `src/app/recibo/[token]`). O `tokenRecibo` só é aceito se bater com `^[A-Za-z0-9]{4,32}$` (mesma regra da página do recibo); se não bater, `desfechoDaSituacao` devolve `null` e a verificação segue, para um valor inesperado não levar o cliente a um 404.

### Hook `useSituacaoSaida` — `ComprovantePublico/useSituacaoSaida.ts` (client)

```ts
useSituacaoSaida(token: string, opts: { ativo: boolean; pixConfirmado: boolean }): { desfecho: Desfecho | null };
```

Um laço de `setTimeout` encadeado (não `refetchInterval`: o ritmo muda por fases e por eventos), mantido em `useRef`, sem estado React por tick (só `desfecho` é estado).

Estado interno (refs): `inicioRitmo`, `ultimaInteracao`, `timer`, `parado: "nenhum" | "oculta" | "ociosa" | "terminal"`, `emVoo` (evita duas consultas ao mesmo tempo).

Fluxo:
1. `ativo` falso → não faz nada (usado enquanto o comprovante ainda não carregou ou durante a conferência do RF9).
2. Ao montar com `ativo`: se a aba está visível, `iniciarRitmo()` (zera `inicioRitmo`, consulta na hora).
3. `consultar()`: chama o serviço. Resposta com desfecho → grava `desfecho`, `parado = "terminal"`, limpa o timer. `not_found` → `parado = "terminal"` (RF7). `rate_limited` ou qualquer outro erro → ignora (RF8). Em seguida, se não terminal, `agendar()`.
4. `agendar()`: não agenda se `document.hidden` (`parado = "oculta"`) ou se `estaOcioso(...)` (`parado = "ociosa"`). Senão `setTimeout(consultar, intervaloDaSituacao(agora − inicioRitmo))`.
5. `visibilitychange`: ocultou → limpa o timer, `parado = "oculta"`; voltou → `iniciarRitmo()` (consulta na hora e recomeça em 5 s) (RF6).
6. Interação (`pointerdown`, `touchstart`, `scroll`, `keydown`, em `window`, `{ passive: true }`): só atualiza `ultimaInteracao = Date.now()` (custo desprezível). Se estava `ociosa`, chama `iniciarRitmo()` (RF6). Interação com a verificação ativa **não** reinicia o ritmo (senão rolar a tela manteria 5 s para sempre).
7. `pixConfirmado` passando de falso para verdadeiro → `iniciarRitmo()` (RF6), se não terminal.
8. Cleanup do `useEffect`: limpa o timer, remove os listeners e marca a execução como cancelada, para uma resposta atrasada não gravar estado depois de desmontar (RF6).

Respostas de uma consulta anterior que chegam depois de `parado = "terminal"` ou de um cleanup são descartadas (contador de geração).

### Conferência no 404 do comprovante (RF9) — dentro de `ComprovantePublico.tsx`
Quando a consulta do comprovante devolve `not_found` (hoje mostra `ComprovanteNaoEncontrado`):
- `useQuery(["situacao-comprovante", token], consultarSituacaoComprovante, { enabled: notFound, retry: false })`.
- Enquanto pendente: `Carregando` (sem piscar "não encontrado").
- Com desfecho: segue o mesmo caminho do polling (recibo ou "Saída registrada").
- Sem desfecho (no pátio, erro ou 404): `ComprovanteNaoEncontrado`, como hoje.
Isso cobre o cliente que reabre ou recarrega o link depois da saída, e o caso em que o comprovante é encerrado entre duas consultas do Pix.

### Ir ao recibo — `useAbrirRecibo(tokenRecibo | null)`
- `useRouter().replace(caminhoDoRecibo(token))` de `next/navigation` (substitui a entrada do histórico; sem recarga total). O hook é chamado só quando o desfecho é `recibo`.
- **Entrada do Pix no histórico:** `usePagamentoPix` faz `pushState` ao abrir a tela do Pix. Substituir só a entrada atual deixaria o comprovante um passo atrás, e o "voltar" retornaria a ele (RF3). Por isso `usePagamentoPix` passa a expor `liberarHistorico(): Promise<void>`: se a entrada do Pix existe, faz `history.back()` e resolve no próximo `popstate` (ou após 500 ms, o que vier primeiro); senão resolve na hora. `useAbrirRecibo` aguarda isso antes do `replace`.
- Enquanto isso, `ComprovantePublico` renderiza `Carregando` (estado `abrindoRecibo`), para o ticket não piscar nem ser interagido.

### Integração em `ComprovantePublico.tsx`
- Chama `useSituacaoSaida(token, { ativo: data !== undefined, pixConfirmado: data ? estaPago(data) : false })`.
- Ordem de renderização: `abrindoRecibo` → `Carregando`; `desfecho.tipo === "sem-valor"` → `SaidaRegistrada`; carregando inicial → `Carregando`; `not_found` → conferência (acima); demais como hoje.
- `SaidaRegistrada` recebe `empresa`, `placa` e `dataHoraSaida`. `empresa` e `placa` só existem quando o comprovante já foi carregado; no caminho do RF9 (sem comprovante) a tela omite o nome da empresa e a placa, e mostra só o logo, o título e a hora (a tela do design fica válida sem esses dois campos).
- Horário: `formatTime(dataHoraSaida)`; se a saída for de outro dia que o do aparelho, `formatDateTime`. `[Pendente de produto]` (ver Riscos).
- `SaidaRegistrada`: `role="status"`; foco no título ao montar; `useRolarAoTrocarDeTela` ou `window.scrollTo(0, 0)`.

### Server vs Client
Todas as peças novas são Client Components (timers, `document`, `window`, `useRouter`). A rota `src/app/comprovante/[token]/page.tsx` continua um Server Component sem mudança; a validação do token na página não muda. Nada de efeito em renderização no servidor: toda leitura de `document`/`window` fica dentro de `useEffect`.

### Arquivos
- Novos: `situacaoSaida.ts`, `useSituacaoSaida.ts`, `useAbrirRecibo.ts`, `SaidaRegistrada.tsx` (+ estilos), e os testes ao lado.
- Alterados: `src/types/veiculo.ts`, `src/lib/api/services/patio.ts`, `ComprovantePublico.tsx`, `usePagamentoPix.ts` (`liberarHistorico`), `index.ts` do componente se necessário.

## Decisões e trade-offs
- **`setTimeout` encadeado em vez de `refetchInterval` do React Query:** o ritmo varia por fases e por eventos (visibilidade, ociosidade, Pix). Um laço explícito é mais simples de raciocinar e de testar com timers falsos do que reconfigurar `refetchInterval` por cálculo. Não há cache a aproveitar: a resposta não é reutilizada em outro lugar.
- **Hook separado da consulta do comprovante e do Pix:** a situação é uma consulta própria (outro endpoint, outro ritmo). Misturar com o `useQuery` do comprovante acoplaria os dois. O único elo é `pixConfirmado`.
- **`router.replace` e não `location.replace`:** equivalentes para o histórico; o roteador evita recarga total e reaproveita o bundle. A mesma rota do QR do recibo é usada, então o recibo não tem comportamento novo.
- **Interação só reinicia o ritmo quando a verificação estava parada por ociosidade:** o PRD cita "tocar ou rolar" apenas como retomada; reiniciar a cada toque manteria 5 s para quem usa a tela.
- **Ociosidade checada a cada agendamento, sem timer próprio:** a verificação para na próxima rodada depois de 10 min (atraso máximo de 30 s). Evita um segundo timer.
- **Erros ignorados em silêncio (RF8 e falhas de rede):** a verificação é uma comodidade; o cliente não deve ver erro por causa dela.
- **Sem abstração genérica de "polling":** só existe este uso; extrair depois se surgir outro.

## Riscos / pontos de atenção
- **Contrato não confirmado:** nomes `situacao`/`tokenRecibo`/`dataHoraSaida` e o código devolvido para token inexistente (404 ou 400). O mapper e o serviço isolam isso.
- **Limite por IP:** várias pessoas no mesmo Wi-Fi do estacionamento compartilham o IP, e 5 s por cliente pode estourar o limite. Mitigado por RF8 (ignorar) e pelas fases de 15 s e 30 s; confirmar o limite com o back.
- **Histórico e a tela do Pix:** a espera pelo `popstate` em `liberarHistorico` é o ponto mais frágil; tem tempo máximo (500 ms) e, na falha, o pior caso é um "voltar" a mais.
- **Aba suspensa pelo navegador:** timers em abas em segundo plano podem atrasar; a volta ao primeiro plano consulta na hora (RF6), então só atrasa a descoberta.
- **Relógio do aparelho:** a ociosidade e as fases usam o relógio local, sem relação com o do servidor (não é necessário corrigir). O horário exibido vem do servidor.
- **Horário da saída:** formato (só hora ou data e hora) segue pendente do produto; a troca é uma linha em `SaidaRegistrada`.
- **Testes com timers:** usar `vi.useFakeTimers()`; simular `document.hidden` e `visibilitychange`; testar a limpeza ao desmontar (nenhum timer pendente).

## Plano de testes (Vitest + Testing Library)
- `situacaoSaida.test.ts`: fases do intervalo (limites 2 min e 5 min), `estaOcioso`, `desfechoDaSituacao` (pátio, recibo, sem valor, desconhecido), token de recibo inválido.
- `patio.test.ts`: `consultarSituacaoComprovante` (mapeamento, 404 e 400 viram `not_found`, 429 sobe).
- `useSituacaoSaida.test.tsx`: consulta ao montar; ritmo 5/15/30 s com timers falsos; para com a aba oculta e retoma com consulta imediata; para após 10 min sem interação e retoma ao tocar; Pix confirmado reinicia em 5 s; 429 e erro de rede ignorados; 404 para de vez; desmontar limpa timer e descarta resposta atrasada.
- `ComprovantePublico.situacao.test.tsx`: no pátio não muda a tela; desfecho recibo chama `router.replace('/recibo/…')` e mostra o carregamento; sem valor mostra "Saída registrada às …"; 404 do comprovante com situação 2 abre o recibo ou a mensagem; 404 com situação 1 mostra "não encontrado"; com a tela do Pix aberta, o histórico é liberado antes do `replace`.
- `SaidaRegistrada.test.tsx`: textos, foco no título, sem empresa e placa.

## Fora de escopo técnico
- Notificações push, SMS ou WhatsApp; websocket ou SSE no lugar da consulta periódica (possível evolução, exige o back).
- Alterar o recibo público, o fluxo do Pix ou a tela do ticket.
- Persistir a situação no aparelho (a tela se reconstrói a cada abertura pela consulta).
- Indicador visual de "verificando" e telemetria do ritmo de consultas.
