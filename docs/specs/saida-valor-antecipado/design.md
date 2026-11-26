# Design Spec: Valor pago antecipado na saída de veículos

Insumo para o Tech Spec. Baseado em `prd.md` (RF1 a RF10). Segue o design system (`src/styles/theme.ts` + `src/components/ui`); nenhum valor visual solto e **nenhum token novo**.

Superfície: a fase **"Confirmar saída"** do `SaidaVeiculoModal` (resumo à esquerda e pagamento à direita no desktop; uma coluna no celular) e o **recibo da saída** (`ReciboSaidaStep`). A fase de pesquisa não muda.

## 1. Telas e estados

### 1.1 Fase "Confirmar saída" com pagamento antecipado (parcial)

O bloco entra no `ResumoSaida`, entre "Entrada / Permanência" e o painel de valor. O painel de valor, hoje só "Valor a cobrar" + número, passa a mostrar a conta em linhas, terminando no valor a cobrar em destaque.

```
┌ Resumo da saída ─────────────────────┐
│ [OPB-7P20]  TERA · VERMELHO          │
│             Carro médio              │
│ ┌ Entrada ────┬ Permanência ───────┐ │
│ │ 26/11 17:55 │ 1h 31min           │ │
│ └─────────────┴────────────────────┘ │
│ ┌ ✓ Pago antecipadamente ──────────┐ │  ← NOVO (fundo successSoft)
│ │ R$ 5,00 · Pix                    │ │
│ │ 26/11 às 18:22                   │ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │ Permanência          R$ 10,00    │ │  ← NOVO (linhas da conta)
│ │ Pago antecipado    − R$ 5,00     │ │
│ │ ┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄ │ │
│ │ VALOR A COBRAR AGORA             │ │
│ │ R$ 5,00                          │ │  (ValueAmount, como hoje)
│ └──────────────────────────────────┘ │
└──────────────────────────────────────┘
```

- O **destaque visual vai para o valor a cobrar** (maior tipografia e borda `accent` do painel, como hoje); o bloco "Pago antecipadamente" é informativo, tom de sucesso, sem competir com o valor.
- A coluna do pagamento (forma, valor recebido, troco) fica como hoje e passa a valer para o **valor a cobrar**. O rótulo do botão de confirmar já mostra o valor a cobrar (`Confirmar Saída · R$ 5,00`) e não muda.

| Estado | Comportamento visual |
|--------|----------------------|
| Sem pagamento antecipado (campo ausente, nulo ou zero) | Nada muda: sem bloco, sem linhas da conta, rótulo "Valor a cobrar" (RF9). |
| Parcial (a cobrar > 0) | Bloco de sucesso + conta + valor a cobrar; rótulo do painel vira "Valor a cobrar agora". |
| Totalmente pago (a cobrar = 0) | Bloco de sucesso + conta; o valor a cobrar usa o texto existente "Nada a cobrar"; a coluna de pagamento mostra a dica "Pago antecipadamente por Pix. Nada a cobrar nesta saída." no lugar de "Sem pagamento nesta saída."; botão de confirmar `Confirmar Saída · Sem cobrança` (comportamento de saída sem cobrança já existente, RF5). |
| Valor a cobrar mudou desde a última exibição | O `Notice` e o valor antigo riscado existentes continuam; o bloco de antecipado e a linha "Pago antecipado" não mudam, e a linha de permanência acompanha o novo valor (RF7). |
| Serviços no valor | A linha "Permanência" é seguida de "Serviços" quando `valorServicos > 0`, antes do "Pago antecipado". |
| Forma desconhecida | Nome neutro "Outra forma" no bloco; sem quebrar o layout (RF4). |
| Data/hora do pagamento ausente | Omite a segunda linha do bloco ("às …"), sem "null" nem espaços vazios. |
| Mensalista | Sem bloco nem conta: não há cobrança e o card de mensalista já explica (o pago antecipado de mensalista não é esperado; [A CONFIRMAR]). |
| Carregando | Skeleton atual, sem mudança. |

### 1.2 Recibo da saída (RF8)

No `ReciboConteudo` (tela e impressão), quando houve pagamento antecipado, a seção de pagamento fica:

```
 Total da permanência        R$ 10,00
 Pago antecipadamente (Pix)   R$ 5,00
   26/11/26 18:22
 Pagamento na saída          Dinheiro
 ─────────────────────────────────────
 Pago na saída                R$ 5,00     ← Total (hoje "Total pago")
```

- O destaque final (`Total`) continua sendo o que foi pago **na saída**, e seu rótulo passa de "Total pago" para "Pago na saída" só quando há antecipado; sem antecipado o recibo é idêntico ao de hoje.
- Totalmente pago antecipadamente: "Pagamento na saída: Sem cobrança" e `Total`: "Pago na saída R$ 0,00".
- [A CONFIRMAR] com o negócio se o recibo deve ser alterado (PRD, pontos em aberto); esta spec descreve a versão proposta.

## 2. Componentes

**Reaproveitados:** `Card`/`Rows` do `ResumoSaida`, `ValuePanel`, `ValueLabel`, `ValueAmount`, `OldValue`, `Notice`, `VisuallyHidden` (de `Saida.styles.ts`), `Hint`, e do recibo `Rows`, `Divider`, `Total`.

**Novos (específicos da saída, em `src/components/veiculos/ResumoSaida/`):**
- `PagoAntecipado`: bloco de sucesso com ícone de check, "Pago antecipadamente", valor, forma e data/hora. Props: `valor`, `forma`, `dataHora`.
- `ContaDoValor`: linhas "Permanência", "Serviços" (opcional) e "Pago antecipado" com sinal de menos, separadas do valor a cobrar por um tracejado.
- Estilos em `ResumoSaida.styles.ts` (`PagoAntecipadoCard`, `ContaLinhas`).

**Sem novos componentes no design system (`src/components/ui`)**; o bloco é específico desta tela. O `StatusBadge tone="success"` não serve aqui (é uma pílula; o bloco precisa de mais informação).

## 3. Tokens usados

Nenhum token novo.
- Cores: `colors.successSoft` (fundo do bloco), `colors.success` (ícone de check), `colors.text` e `colors.textMuted` (valores e rótulos), `colors.border` (tracejado da conta), `colors.accent` (borda do painel, já existente).
- Espaçamento: `space[1]` a `space[4]`, igual ao resto do resumo.
- Tipografia: `fontSizes.xs` (rótulos), `sm` (linhas e bloco), `xl` (valor a cobrar, já existente); `fontWeights.bold` para valores; `font-variant-numeric: tabular-nums` nos valores.
- Raios: `radii.md` no bloco; `radii.lg` no painel (já existente).
- A cor `success` aparece junto de ícone e texto "Pago", nunca sozinha (contraste de `success` sobre `successSoft` já validado em `theme.test.ts` com 3:1 para ícone; o texto do bloco usa `colors.text`).

## 4. Responsividade e acessibilidade

- **Celular:** uma coluna; o bloco ocupa a largura toda e quebra a data para a segunda linha. A soma dos novos elementos (bloco + conta) deve manter o botão de confirmar alcançável com no máximo uma rolagem curta; o bloco é compacto (duas linhas).
- **Desktop (md+):** o bloco e a conta ficam na coluna do resumo, à esquerda; o pagamento segue à direita sem mudança.
- **Leitor de tela:** o bloco é `role="group"` com nome "Pagamento antecipado" e texto corrido "Pago antecipadamente: R$ 5,00 por Pix em 26/11 às 18:22"; a conta é uma lista de definição (`dl`) e o sinal de menos é lido ("menos R$ 5,00" via `VisuallyHidden`). O valor a cobrar mantém o rótulo "Valor a cobrar agora" e continua o último elemento do painel.
- **Foco/anúncio de fase:** o anúncio da fase "Veículo encontrado. Confirme os dados e o pagamento." passa a incluir "Parte do valor já foi paga antecipadamente." quando há antecipado.
- **Contraste e cor:** nenhuma informação depende só de cor (ícone + texto "Pago antecipadamente"); alvos de toque dos botões inalterados (44px).
- **Impressão do recibo:** as novas linhas seguem o estilo monocromático do recibo (sem fundo colorido), preto sobre branco.
- **Movimento:** nenhuma animação nova.

## 5. Perguntas para o Tech Spec

- Campos da consulta de saída: `valorAntecipado`, `formaPagamentoAntecipado`, `dataHoraAntecipado`, `valorCalculado`, `valorPermanencia`, `valorServicos`; confirmar com o back que `valor` já desconta o antecipado e se a linha "Permanência" usa `valorPermanencia` ou `valorCalculado`.
- O envio da saída (`SaidaPayload`: `valor` e `formaPagamento`) com valor a cobrar zero: confirmar o que o back exige (a tela já trata "sem cobrança" hoje).
- Mapeamento de código de forma antecipada para o nome (reaproveitar `getFormaPagamentoLabel`, com "Outra forma" para código desconhecido).
- Dados do recibo: levar `valorAntecipado`, forma e data de `consultaRecibo` para `ReciboData`.
