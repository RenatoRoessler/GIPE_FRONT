# Tech Spec: Recebimento antecipado

## Referências
- PRD: [./prd.md](./prd.md) (RF1 a RF15)
- Design: [./design.md](./design.md). A seção "Design" abaixo só referencia essa spec.
- Relacionado: `docs/specs/saida-valor-antecipado/` (como o valor antecipado aparece na saída; já lê `valorAntecipado`, `formaPagamentoAntecipado` e `dataHoraAntecipado`).
- Contratos (conferidos no ambiente real em 2026-12-21, só leitura):
  - `GET /patio/{idPatio}/tabela-preco`
    ```json
    { "patioId": 16, "rotatividadeId": 24, "rotatividadeDescricao": "teste preço 1", "toleranciaEntradaMinutos": 0,
      "faixas": [ { "minutosLimite": 60, "valor": 5.00, "diaria": false, "horaLimiteSaida": "18:20" },
                  { "minutosLimite": 720, "valor": 40.00, "diaria": true, "horaLimiteSaida": "05:20" } ] }
    ```
    `horaLimiteSaida` é "HH:MM", contado a partir da **hora da entrada** (entrada 17:20 + 60 min = 18:20) e pode cair no dia seguinte.
  - `POST /patio/{idPatio}/pagamento-antecipado` com `{ "valor": 20.00, "formaPagamento": 1 }` (Bearer). **Não foi chamado** na verificação (grava dinheiro). O corpo da resposta e os erros são `[A CONFIRMAR]`; a spec não depende do corpo, só do status 2xx.
  - O `baseURL` do cliente HTTP já termina em `/api/v1`, então os caminhos nos serviços começam em `/patio/...`.

## Design
- **Telas/estados:** botão no comprovante e etapa "Cobrar antecipado" (carregando, pronto, erro da tabela, tabela vazia, meios de pagamento carregando/erro/vazio, enviando, erro ao registrar, sucesso). Detalhe em `design.md` seções 1.1 a 1.4.
- **Reaproveitados:** `Modal`, `Button`, `BackButton`, `PlateDisplay`, `OptionGroup`, `InlineNotice`, `ErrorBanner`, `Skeleton`, `VisuallyHidden`, `saidaIcons`, `useMeiosPagamento`, `FORMAS_SAIDA`, `formatBRL`, `mensagensDoErro`.
- **Novos:** `RecebimentoAntecipadoStep`, `ResumoPeriodo` e `RecebimentoConfirmado` em `src/components/veiculos/RecebimentoAntecipado/`. Nada novo em `src/components/ui`; só um ajuste no `OptionGroup` (ver Arquitetura).
- **Tokens:** nenhum novo (`surfaceMuted`, `border`, `success`, `successSoft`, `text`, `textMuted`, `space`, `fontSizes`, `radii`).

## Arquitetura da solução

### Contratos de dados (`src/types/recebimentoAntecipado.ts`, novo)

```ts
// Uma faixa da tabela de preço do pátio, já pronta para a tela.
export type FaixaAntecipado = {
  minutos: number;        // minutosLimite
  valor: number;          // em reais, > 0
  diaria: boolean;
  horaLimite: string;     // "HH:MM" (corta segundos, se vierem)
  proximoDia: boolean;    // horaLimite <= hora da entrada: o limite cai no dia seguinte
};

export type TabelaAntecipado = { patioId: number; descricao: string | null; faixas: FaixaAntecipado[] };

export type PagamentoAntecipadoPayload = { valor: number; formaPagamento: number };
```

- `proximoDia` precisa da hora da entrada, que a tabela não traz: o mapper recebe `dataHoraEntrada` (a `EntradaRegistrada` que o modal já tem) e compara só HH:MM. `horaLimite <= HH:MM da entrada` indica dia seguinte (24h exatas também).
- Dinheiro como `number` em reais, igual ao resto do projeto; `formatBRL` só na exibição.

### Serviço e mapper (`src/lib/api/services/`)

| Arquivo | Conteúdo |
|---------|----------|
| `recebimentoAntecipado.mapper.ts` | `fromTabelaAntecipado(data: unknown, dataHoraEntrada: string): TabelaAntecipado`. Usa `toNumber`/`toText` de `mapperUtils`. Descarta faixa com valor ≤ 0, minutos inválidos ou hora ilegível; ordena por `minutos`. Resposta fora do formato vira tabela com `faixas: []` (cai no estado "vazio"), sem quebrar. |
| `recebimentoAntecipado.ts` | `consultarTabelaAntecipado(patioId, dataHoraEntrada, signal?)` → `GET /patio/${patioId}/tabela-preco`; `registrarPagamentoAntecipado(patioId, payload)` → `POST /patio/${patioId}/pagamento-antecipado`, devolve `void`. |
| `*.test.ts` | Mapper (ordem, descarte, `proximoDia`, "HH:MM:SS", resposta vazia/lixo) e serviço (caminho, método, corpo `{ valor, formaPagamento }`), no padrão de `patio.test.ts`. |

Erros sobem como `ApiError` (já traduzido por `client.ts`); `mensagensDoErro` monta o texto.

### Regras puras (`src/components/veiculos/RecebimentoAntecipado/recebimentoAntecipado.ts`, novo)

- `rotuloDoPeriodo(faixa)`: `diaria` → "Diária"; senão minutos → "1h", "2h", "1h30" (horas cheias sem sufixo de minutos; múltiplos de 60 como `Nh`).
- `rotuloLongoDoPeriodo(faixa)`: "Até 2 horas" / "Até 1 hora 30 min" / "Diária" (resumo e `ariaLabel`).
- `textoLimite(faixa)`: "Pode sair até 19:20" ou "Pode sair até 05:20 de amanhã".
- `faixaPadrao(faixas)`: a de `minutos` mais próximo de 120; empate escolhe a menor (resolve a questão 4 do PRD).
- `formaPadrao(opcoes)`: Pix se aceito; senão a primeira aceita.
- `textoBotao(valor, forma)`: "Receber R$ 10,00 no Pix" / "em dinheiro" / "no crédito" / "no débito".
- Testes unitários de cada função (arquivo `recebimentoAntecipado.test.ts`).

### Hooks (`src/components/veiculos/RecebimentoAntecipado/`)

- `useTabelaAntecipado(entrada)`: `useQuery` com chave `["tabela-preco", patioId]`, `staleTime` de 60 s, `refetchOnWindowFocus: false`; `queryFn` chama `consultarTabelaAntecipado`. Habilitado só quando a etapa está aberta (o hook só monta na etapa).
- `usePagamentoAntecipado(patioId)`: `useMutation` com `registrarPagamentoAntecipado`; em `onSuccess` invalida `PATIO_QUERY_KEY` (o pátio passa a ter `valorAntecipado`) e `CAIXA_KEY` (o recebimento é uma entrada de caixa, ver `useCaixa.ts`). Nenhuma atualização otimista: nada é dado como pago antes da resposta (RF11).

### Componentes (todos Client Components, com `"use client"`)

| Componente | Responsabilidade |
|------------|------------------|
| `RecebimentoAntecipadoStep` | Recebe `entrada: EntradaRegistrada`, `onVoltar`, `onRecebido(resumo)`. Guarda `periodo` (minutos escolhidos) e `forma`; o período padrão e a forma padrão são aplicados **quando os dados chegam** (derivados: `periodo ?? faixaPadrao(...)`, sem `useEffect` de sincronização). Monta cabeçalho (ticket + `PlateDisplay`), `OptionGroup` de períodos (`columns={4}`), `ResumoPeriodo`, `OptionGroup` de formas, `InlineNotice` e o botão no `footer` do modal. Trata os estados de carregamento/erro da tabela e dos meios. |
| `ResumoPeriodo` | Puro de apresentação: período, valor e `textoLimite`; `aria-live="polite"`. |
| `RecebimentoConfirmado` | Sucesso: valor, forma, horário limite e "Concluir". |

O botão de confirmação e o "Voltar" precisam do `footer` do `Modal`; por isso o `EntradaVeiculoModal` monta o rodapé a partir de uma pequena `ref`/callback do estado da etapa (ver "Integração no modal"). Alternativa mais simples e preferida: o `RecebimentoAntecipadoStep` renderiza o próprio botão no fim do corpo com `position: sticky; bottom: 0` (fundo `surface`, borda superior `border`), evitando acoplar o rodapé do modal ao estado interno da etapa.

### Ajuste no `OptionGroup` (`src/components/ui/OptionGroup/`)

- `OptionGroupOption` ganha `sublabel?: string`: segunda linha do tile (só na variante `tile`), em `fontSizes.xs`/`textMuted` (selecionado herda a cor do tile). Com `sublabel`, o conteúdo do tile fica em coluna, centralizado.
- Sem `sublabel`, nada muda (os usos atuais seguem idênticos); o teste existente continua valendo, e entra um novo para o `sublabel`.
- O `ariaLabel` da opção traz o nome completo ("2 horas, R$ 10,00, pode sair até 19:20").
- A grade de 4 colunas usa as props já existentes (`columns={4}`); quebra em novas linhas por ser `grid` com `repeat(4, minmax(0, 1fr))`.

### Integração no modal e no comprovante

- `ReciboEntradaStep`: nova prop opcional `onReceberAntecipado?: () => void`. Com ela, renderiza o botão "Receber Antecipado" (`Button variant="primary"`) antes de "Concluir"; sem ela, o componente é idêntico ao de hoje (testes atuais intactos).
- `EntradaVeiculoModal`:
  - Novo estado `recebimento: "fechado" | "cobrando" | { valor: number; forma: number; limite: string }`.
  - Com `entrada` registrada, gancho resolvido e `recebimento === "fechado"` → `ReciboEntradaStep` com `onReceberAntecipado={() => setRecebimento("cobrando")}`.
  - `"cobrando"` → `RecebimentoAntecipadoStep` (título "Cobrar antecipado", `size="md"`); o voltar volta a `"fechado"`; durante o envio, voltar e fechar ficam travados (mesma regra do `isSending` da entrada).
  - Objeto de resumo → `RecebimentoConfirmado`; "Concluir" chama o `handleConcluir` existente. Fechar o modal em qualquer dessas etapas segue o `handleClose` atual (entrada já registrada: conclui sem descartar).
  - Como o recebimento só existe dentro desta sessão do modal, o botão "Receber Antecipado" deixa de aparecer depois de cobrado simplesmente porque a etapa de sucesso substitui o comprovante (resolve o ponto 5 do design: não é preciso consultar o pátio).
- **Permissão (RF14):** o botão aparece para quem já pode registrar entrada (área `Patio`); a regra de quem pode receber é do back, e um 403 aparece como o banner de erro ("Você não tem permissão para realizar esta ação."). Não cria nova `AREA`. Se o negócio exigir restringir por perfil, é uma `AREA.RecebimentoAntecipado` + `useCan` no modal (mudança pequena, fora desta versão).

### Server vs Client
Tudo Client Component: depende de estado, TanStack Query e do modal já cliente. Nenhuma página ou rota nova; sem mudança de roteamento. Os arquivos do serviço e do mapper são módulos puros (sem `"use client"`).

## Decisões e trade-offs

1. **Etapa dentro do modal existente**, não um modal novo: reaproveita `Modal`, `handleClose`, `isSending` e a invalidação do pátio, e não empilha camadas no celular.
2. **A tela não calcula nada que o servidor já devolve** (valor e `horaLimiteSaida`); só descobre `proximoDia` por comparação de HH:MM. Evita divergência de fuso e regra de tolerância (`toleranciaEntradaMinutos` fica ignorado nesta versão).
3. **Selo "Melhor valor" removido.** O design o deixava opcional; calcular custo por hora é regra de negócio que o servidor não devolve, então fica fora (resolve o ponto 3 do design).
4. **`sublabel` no `OptionGroup` em vez de uma variante nova:** mudança aditiva e pequena; `card` é grande demais para 4 colunas no celular.
5. **Sem atualização otimista e sem leitura do corpo do POST:** o POST ainda não foi observado; a confirmação mostra o que o operador escolheu, depois de uma resposta 2xx.
6. **Período e forma padrão derivados em tempo de render** (estado só guarda escolha explícita do usuário), sem `useEffect`, seguindo `code-best-practices`.
7. **Permissão herdada da entrada**, enforcement no back (ver acima), para não inventar perfis sem decisão de negócio.

## Riscos / pontos de atenção

- **POST nunca chamado:** formato de sucesso e de erro (código de caixa fechado, valor fora da tabela, veículo já pago) são `[A CONFIRMAR]`. Mitigação: tratar qualquer erro com `mensagensDoErro` e cobrir o POST só com testes mockados; validar com o back antes de produção. **Não testar o POST contra o ambiente real sem combinar**, pois ele lança no caixa.
- **Caixa fechado:** o recebimento provavelmente exige caixa aberto (como a entrada). A mensagem do back deve aparecer no banner; se vier genérica, tratar no QA.
- **Cobrança em duplicidade:** protegida pelo botão desabilitado durante o envio e pela troca de tela no sucesso. Um duplo toque muito rápido antes do primeiro render é coberto por `mutation.isPending` mais um guarda de ref no handler.
- **Veículo já pago antecipadamente fora desta sessão** (operador reabre o pátio e o fluxo de entrada não se aplica): o botão só existe no comprovante recém-gerado; a duplicidade por outro caminho é do back.
- **Mudança de preço entre a consulta e a confirmação:** `staleTime` de 60 s limita o risco; o valor enviado é o exibido e o back valida.
- **Tabela com `toleranciaEntradaMinutos`:** ignorada; se for mudar o horário limite, o back já o reflete em `horaLimiteSaida`.
- **Hora limite do dia seguinte** depende da comparação com a hora da entrada em horário local do navegador; a `dataHoraEntrada` do back vem sem fuso (como já tratado em `formatTime`), então a comparação usa só HH:MM da própria string, não `Date`.
- **Next.js:** componentes e hooks não usam APIs de roteamento novas; antes de codar, conferir `node_modules/next/dist/docs/` apenas se surgir algo fora do padrão atual do projeto (AGENTS.md).

## Testes

- Unitários: mapper, regras puras, `OptionGroup` com `sublabel`.
- Componente (Vitest + Testing Library, padrão do repo, com `QueryClientProvider` e mocks dos serviços): `RecebimentoAntecipadoStep` (padrões, troca de período e forma atualiza resumo e botão, 7 faixas, estados de carregamento/erro/vazio, envio e bloqueio, erro com escolhas preservadas, sucesso), `ReciboEntradaStep` (botão só com a prop), `EntradaVeiculoModal` (fluxo comprovante → cobrar → sucesso → concluir; voltar não cobra).
- E2E/QA (`executar-qa`): usa o ambiente de teste e um caixa aberto; o POST real só após alinhar com o back.

## Fora de escopo técnico

- Versões 2 e 3 do protótipo.
- Cobrar antecipado a partir do pátio ou da busca do veículo (só depois da entrada).
- Valor livre, geração de Pix/QR, integração com maquininha, estorno e recibo do recebimento antecipado.
- Nova área de permissão por perfil para o recebimento.
- Mudar a exibição do valor antecipado na saída (já tratada em `saida-valor-antecipado`).
- Cálculo de custo por hora e selo "Melhor valor".
