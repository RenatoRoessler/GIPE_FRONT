# Tech Spec: Valor pago antecipado na saída de veículos

## Referências
- PRD: [./prd.md](./prd.md) (RF1 a RF10)
- Design: [./design.md](./design.md) (bloco "Pago antecipadamente", conta do valor e recibo). A seção "Design" abaixo só referencia essa spec.
- Contexto: o Pix antecipado nasce no comprovante do cliente (`docs/specs/pagamento-pix-comprovante/`). Exemplo de resposta da consulta de saída em `docs/specs/input.md`.
- Pontos `[A CONFIRMAR]`: o back só mostrou um exemplo; a interpretação dos campos está nas Decisões e nos Riscos.

## Design
- **Telas/estados:** fase "Confirmar saída" (parcial, totalmente pago, valor mudou, serviços, forma desconhecida, sem data, mensalista) e recibo da saída (tela e impressão). Detalhe em `design.md` seções 1.1 e 1.2.
- **Reaproveitados:** `ValuePanel`, `ValueLabel`, `ValueAmount`, `OldValue`, `Notice`, `Hint`, `VisuallyHidden` (`Saida.styles.ts`), `Rows`/`Divider`/`Total` do recibo, `formatBRL`, `formatDateTime`, `formaPagamentoLabel`.
- **Novos (específicos da saída):** `PagoAntecipado` e `ContaDoValor` em `src/components/veiculos/ResumoSaida/`. Nada novo em `src/components/ui`.
- **Tokens:** nenhum novo (`successSoft`, `success`, `text`, `textMuted`, `border`, `accent`).

## Arquitetura da solução

### Contrato de dados (`src/types/saida.ts`)
`SaidaConsulta` ganha campos **opcionais** (a consulta sem pagamento antecipado os devolve nulos ou os omite, e respostas antigas continuam válidas):

```ts
// Em reais, como `valor`. [A CONFIRMAR com o back] O exemplo mostra valor = valorCalculado − valorAntecipado.
valorCalculado?: number | null;
valorPermanencia?: number | null;
valorServicos?: number | null;
valorAntecipado?: number | null;
// Mesmo código de FORMA_PAGAMENTO (2 = Pix).
formaPagamentoAntecipado?: number | null;
// ISO sem fuso.
dataHoraAntecipado?: string | null;
```

Não há mapper novo: `consultarSaida` já devolve o corpo como veio e os campos são lidos com tolerância nos helpers abaixo. O envio da saída (`SaidaPayload`) **não muda**: `valor` continua sendo `valorACobrar(consulta)` e a forma a escolhida.

### Regras puras (`src/components/veiculos/saida.ts`)
- `pagoAntecipado(consulta): { valor: number; forma: number | null; dataHora: string | null } | null`: devolve dados só se `!mensalista` e `valorAntecipado` em centavos é maior que zero; nunca devolve NaN/undefined.
- `getFormaAntecipadaLabel(forma)`: nome pelo `formaPagamentoLabel` para códigos conhecidos; `null` ou código fora de `FORMA_PAGAMENTO_OPTIONS` vira "Outra forma" (o helper atual devolveria "Forma 7").
- `contaDoValor(consulta)`: devolve as linhas da conta (`{ rotulo, valor }[]`) ou `null` quando elas não fecham. Regras: total devido = `valorCalculado` (ou, sem ele, `valor + valorAntecipado`); com `valorServicos > 0` e `valorPermanencia` informado, duas linhas ("Permanência", "Serviços"); senão uma ("Permanência"); depois a linha "Pago antecipado" negativa. As linhas só aparecem se `total − antecipado` for igual ao `valor` da consulta em centavos (`valoresIguais`); do contrário devolve `null` e a tela mostra só o bloco e o valor a cobrar (o back manda).
- Nada disso altera `valorACobrar`, `semCobranca`, `getPagamentoStatus` nem o cálculo de troco.

### Tela de saída (todos Client Components, como o resto do fluxo)
| Arquivo | Mudança |
|---|---|
| `veiculos/ResumoSaida/PagoAntecipado.tsx` (novo) | Bloco `role="group"` "Pagamento antecipado": check, "Pago antecipadamente", valor, forma e `formatDateTime` (omitido sem data). Props: `valor`, `forma`, `dataHora`. |
| `veiculos/ResumoSaida/ContaDoValor.tsx` (novo) | `dl` com as linhas da conta; sinal de menos visual com `VisuallyHidden` "menos". Props: `linhas`. |
| `veiculos/ResumoSaida/ResumoSaida.styles.ts` | `PagoAntecipadoCard` (fundo `successSoft`, raio `md`) e `ContaLinhas` (tracejado `border`). |
| `veiculos/ResumoSaida/ResumoSaida.tsx` | Com `pagoAntecipado(consulta)`: renderiza o bloco antes do `ValuePanel`, as linhas da conta dentro do painel e o rótulo "Valor a cobrar agora". Sem antecipado, saída idêntica à atual. O `Notice` de valor alterado e o `OldValue` continuam. |
| `veiculos/SaidaVeiculoModal/SaidaVeiculoModal.tsx` | `anuncioDaFase` recebe se há antecipado e acrescenta "Parte do valor já foi paga antecipadamente."; a `Hint` de saída sem cobrança diz "Pago antecipadamente por Pix. Nada a cobrar nesta saída." quando há antecipado. Nada muda em `useSaidaFlow`: o registro com valor zero e a forma padrão já é aceito pelo back para qualquer saída sem cobrança. |

### Recibo (RF8)
- `ReciboSaidaStep.tsx`: calcula `pagoAntecipado(consulta)` e `contaDoValor(consulta)` (a `consultaRecibo` é a consulta da fase de pagamento) e monta em `ReciboData` os campos novos opcionais `antecipado?: { valor; forma; dataHora }` e `totalPermanencia?: number | null`.
- `ReciboConteudo.tsx` (tela e impressão usam o mesmo componente): com `antecipado`, mostra "Total da permanência", "Pago antecipadamente (forma)" com valor e data, "Pagamento na saída" e troca o rótulo do `Total` para "Pago na saída"; sem `antecipado`, idêntico ao de hoje.
- Mensalista: `pagoAntecipado` devolve `null`; nada muda.
- `podeGerarNota` e o valor enviado à nota fiscal continuam com `saida.valor` (o que foi pago na saída); ver Riscos.

### Testes (Vitest + Testing Library, colados ao código)
- `saida.test.ts`: `pagoAntecipado` (zero, nulo, ausente, mensalista), `getFormaAntecipadaLabel` (Pix, código desconhecido, nulo), `contaDoValor` (com e sem serviços, soma que não fecha, sem `valorCalculado`).
- `ResumoSaida.test.tsx`: sem antecipado nada muda; parcial mostra bloco, conta e "Valor a cobrar agora"; total pago mostra "Nada a cobrar"; data ausente; forma desconhecida; `Notice` de valor alterado com antecipado; conta omitida quando não fecha.
- `SaidaVeiculoModal.test.tsx`: anúncio e dica de "pago antecipadamente"; confirmar com valor a cobrar zero registra valor 0 e forma padrão e não exige forma nem valor recebido; confirmar parcial exige forma e troco sobre o valor a cobrar.
- `ReciboConteudo.test.tsx` e `ReciboSaidaStep.test.tsx`: linhas novas e rótulo "Pago na saída" com antecipado; recibo idêntico sem antecipado; também no `#recibo-print-root`.

## Decisões e trade-offs
- **Só leitura de dados novos:** o fluxo de registro não muda (o back já decide o valor a cobrar). Menor risco: se a interpretação dos campos estiver errada, a tela mostra informação a mais, mas não cobra errado.
- **`valor` é a verdade da cobrança:** a tela nunca recalcula o valor a cobrar (RF3); as linhas da conta são só explicação e somem se não fecharem em centavos (convênio, arredondamento), em vez de mostrar uma conta que não bate.
- **Helpers puros em `saida.ts`** (e não dentro dos componentes): centralizam as regras de "há antecipado?", nome da forma e conta, e permitem testar sem renderizar; seguem o padrão de `valorACobrar` e `semCobranca`.
- **"Outra forma" em vez de `Forma N`:** operadores não conhecem códigos; helper próprio só para o antecipado, sem alterar `formaPagamentoLabel` usado por caixa e relatórios.
- **Componentes novos locais, não no design system:** o bloco só existe na saída; promover a `src/components/ui` só se outra tela precisar.
- **Mesmo `ReciboConteudo` para tela e impressão:** uma única alteração cobre os dois; o recibo continua monocromático.
- **Data com `formatDateTime`:** mantém o formato do restante do sistema (por exemplo, "26/11/26 18:22"); o exemplo "26/11 às 18:22" do design é ilustrativo.

## Riscos / pontos de atenção
- **Interpretação dos campos não confirmada:** `valor = valorCalculado − valorAntecipado` e `formaPagamentoAntecipado` 2 = Pix vêm de um único exemplo. Se o `valor` já incluir ou não o antecipado de outro modo, a conta some (por não fechar) e fica só o bloco; confirmar com o back antes de liberar.
- **Nota fiscal com valor parcial:** `NotaFiscalModal` usa `saida.valor` (o pago na saída). Com antecipado, a nota talvez deva cobrir o total. Fora desta entrega; combinar com o negócio. Com valor pago na saída zero, a nota não é oferecida (`saida.valor > 0`).
- **Recibo público (`/recibo/[token]`) e relatórios:** mostram o valor e a forma da saída, não o antecipado; o cliente pode ver "R$ 5,00" e estranhar. Fora de escopo, mas deve entrar no backlog.
- **Mensalista com antecipado:** ignorado de propósito (não há cobrança); se existir na prática, perde-se a informação na tela.
- **Valor pago a mais:** se o antecipado ultrapassar o valor devido, o `valor` vem zero (ou negativo?) `[A CONFIRMAR]`; `valorACobrar` já trata zero como sem cobrança, mas um valor negativo precisa de proteção: tratar `valor < 0` como zero na tela e no registro seria uma mudança em `valorACobrar`; só fazer se o back confirmar que acontece.
- **Altura no celular:** o bloco e a conta aumentam a coluna do resumo; conferir que o botão de confirmar continua alcançável (design.md seção 4).
- **Recálculo ao confirmar:** a comparação de "valor mudou" usa só o valor a cobrar; se só o antecipado mudasse entre consultas (improvável), o aviso não aparece, mas o valor cobrado seria o novo da consulta de qualquer forma.

## Fora de escopo técnico
- Gerar ou consultar o Pix (comprovante do cliente).
- Estorno, edição ou devolução do pagamento antecipado.
- Mudanças em cálculo de preço, convênio, serviços, nota fiscal, recibo público, relatórios, dashboard e fechamento de caixa.
- Mudanças em `useSaidaFlow`, no payload de registro e na busca/localização do veículo.
