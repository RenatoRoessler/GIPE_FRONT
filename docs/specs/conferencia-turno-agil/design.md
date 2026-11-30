# Design: Conferência Ágil de Turno e Fechamento

Insumo: `prd.md` desta pasta e a referência `docs/specs/WhatsApp Image 2026-11-30 at 11.06.27.jpeg`. Tema escuro como na referência; todos os valores vêm de `src/styles/theme.ts` e funcionam igualmente no tema claro.

## 1. Telas e estados

Uma única estrutura, o **modal de conferência**, usada por "Assumir turno" e "Fechar caixa". Substitui o conteúdo de `PassarTurnoModal` e `FecharCaixaModal`; o resumo pós-conclusão (`ResumoFechamento`) não muda.

### Estrutura (de cima para baixo)

1. **Cabeçalho** (já fornecido pelo `Modal`): título + botão fechar.
   - Abaixo do título, uma linha de contexto em fonte mono, caixa alta, `textMuted`:
     - Assumir turno: `RECEBENDO DE CARLOS · 08:00 → 20:56`
     - Fechar caixa: `TURNO DE CARLOS · 08:00 → 20:56`
2. **Corpo** (rola, se precisar), com quatro blocos separados por `space[4]`:
   - **Fundo de caixa**
   - **Dinheiro recebido**
   - **Recebido maquininha (PIX + Cartão)**
   - **Observação (opcional)** (campo de texto de várias linhas, 2 linhas visíveis, `maxLength` 200)
3. **Rodapé fixo** com os totais e o botão de confirmar.

### Bloco de valor (repetido 3x)

- Rótulo acima (`fontWeights.bold`, `fontSizes.md`, `text`).
- **Campo de valor**: prefixo "R$" em `textMuted` + número grande à direita do prefixo (`fontSizes.xl`, `fontWeights.bold`, `tabular-nums`). Placeholder `0,00` em `textMuted`. Altura confortável para toque (mín. `layout.touchTarget`, na prática ~`space[6]*2`), borda `borderStrong`, raio `radii.lg`, fundo `surface`.
- **Faixa "Esperado pelo sistema"** colada abaixo do campo: fundo `surfaceMuted`, raio `radii.md`, texto à esquerda em `textMuted` (`fontSizes.sm`) e valor à direita em `accent`, `bold`, `tabular-nums`. É informativa, não interativa.

### Rodapé

- Linha 1: "Total do turno" (`textMuted`) à esquerda; valor em `accent`, `fontSizes.xl`, `extrabold` à direita.
- Linha 2: "Total em caixa (com fundo)" (`textMuted`, `fontSizes.sm`) à esquerda; valor em `text`, `semibold` à direita.
- Botão principal `Button` largura total: "Confirmar" (Assumir turno) / "Fechar caixa" (Fechar caixa; variante `danger` como hoje). O botão "Cancelar" some do rodapé: o "×" do cabeçalho e o Esc cobrem (ganha espaço no celular).
- Totais: **Total do turno** = dinheiro + maquininha digitados; **Total em caixa** = Total do turno + fundo digitado. Campos vazios contam zero.

### Estados

| Estado | Comportamento |
|---|---|
| Padrão | Campos vazios com placeholder `0,00`; esperados visíveis; totais mostram `R$ 0,00`. |
| Preenchendo | Totais atualizam a cada tecla; o campo em foco usa anel `focus`. |
| Erro de campo | Borda `danger` + mensagem abaixo da faixa de esperado, associada via `aria-describedby`. |
| Erro de API | `ErrorBanner` no topo do corpo (`role="alert"`), formulário permanece editável. |
| Enviando | Campos e botão desabilitados; botão com "Confirmando…" / "Fechando…". |
| Sucesso | Troca para `ResumoFechamento` (já existente). |
| Carregando esperados | Os esperados vêm do turno já carregado na página do caixa, então não há loading próprio; se algum esperado vier indisponível, a faixa mostra "—". |
| Vazio de forma | Se o turno não tem movimento eletrônico, o esperado da maquininha é `R$ 0,00` e o campo continua visível. |

### Diferença esperado × digitado
Para não depender só de cor (PRD, acessibilidade), quando o operador digita um valor diferente do esperado, a faixa de esperado ganha à direita do valor um texto curto "falta R$ X" / "sobra R$ X" (reuso de `Diferenca`), em `danger`/`caution`. Valor igual: nada é mostrado (sem ruído). Isto é só um aviso; não bloqueia a confirmação.

## 2. Componentes

**Reaproveitar**
- `Modal` (`size="sm"`, tela cheia no celular, cabeçalho e rodapé fixos): já atende.
- `Button`, `ErrorBanner`, `Text`, `Diferenca`, `Input` (para a Observação, em versão multilinha se não houver, ver abaixo).

**Criar (no design system, `src/components/ui`)**
- `CampoValor` (valor monetário grande com prefixo "R$"): rótulo, prefixo, input numérico, `error`, `hint` para leitor de tela, integra o teclado próprio (`TECLADO_DECIMAL`) como o `Input` atual. Segue o mesmo contrato de props do `Input` (`label`, `error`, `teclado`, `disabled`).
- `FaixaEsperado` (rótulo + valor + diferença opcional): faixa informativa colada ao campo. Pode viver junto do `CampoValor` como slot (`esperado`, `diferenca`).
- Campo de texto multilinha para Observação: verificar se existe `Textarea` em `src/components/ui`; se não, criar.

**Criar (na feature `caixa`)**
- `ConferenciaTurno`: compõe cabeçalho de contexto, três blocos de valor, observação e rodapé de totais. É recebido por `PassarTurnoModal` e `FecharCaixaModal` com props: `titulo`, `contexto`, `esperados`, `rotuloConfirmar`, `variantConfirmar`, `onConfirmar`. Substitui `ConferenciaFields` nos dois modais.
- `TotaisTurno`: rodapé com Total do turno e Total em caixa.

## 3. Tokens usados

Nada de valor solto. Mapa:

| Elemento | Token |
|---|---|
| Fundo do modal | `colors.background` |
| Campo de valor | fundo `colors.surface`, borda `colors.borderStrong`, raio `radii.lg` |
| Faixa de esperado | fundo `colors.surfaceMuted`, raio `radii.md` |
| Valor esperado e Total do turno | `colors.accent` (amarelo no escuro, asfalto no claro) |
| Rótulos secundários, prefixo "R$", placeholder | `colors.textMuted` |
| Valores | `fontSizes.xl`/`lg`, `fontWeights.bold`/`extrabold`, `font-variant-numeric: tabular-nums` |
| Linha de contexto | `fontFamilies.mono`, `fontSizes.xs`, caixa alta, `textMuted` |
| Espaçamento | `space[2]` interno da faixa, `space[3]` entre rótulo/campo/faixa, `space[4]` entre blocos |
| Botão | `Button` (primário `colors.primary`/`onPrimary`; `danger` no fechamento) |
| Erro / sobra / falta | `colors.danger`, `colors.caution` (com texto) |
| Alvos de toque | `layout.touchTarget` |

**Tokens novos:** nenhum. O botão amarelo da referência é o `primary` existente.

## 4. Responsividade

- **Celular (< `breakpoints.md`)**: foco principal. Modal em tela cheia (padrão do `Modal`); cabeçalho e rodapé fixos, só o corpo rola. O rodapé respeita a área segura do aparelho (já tratada pelo `Modal`). Com o teclado próprio aberto, o `Modal` já reduz a altura (`--teclado-altura`); os totais permanecem visíveis acima do teclado. Ao focar um campo, ele rola para dentro da área visível.
- **Tablet/desktop (≥ `breakpoints.md`)**: modal centralizado `size="sm"`, mesma estrutura em coluna única (3 campos em coluna é mais rápido de percorrer que uma grade); o rodapé continua na parte inferior do modal.
- Sem rolagem horizontal em nenhum tamanho; valores longos (R$ 1.000.000,00) reduzem sem quebrar a linha.

## 5. Acessibilidade (AA)

- Cada campo com `label` associado; faixa de esperado referenciada por `aria-describedby` do campo ("Esperado pelo sistema: R$ 320,00"), para o leitor de tela anunciar ao focar.
- Totais em região `role="status"` com `aria-live="polite"`, mas com atualização agrupada (não anunciar a cada tecla; anunciar ao sair do campo).
- Contraste: `accent` sobre `surfaceMuted` e `textMuted` sobre `surface` seguem o tema, que já cumpre AA; diferença sempre com texto, não só cor.
- Foco inicial no primeiro campo (`data-autofocus` no Fundo de caixa); ordem de tabulação = ordem visual; Enter no último campo confirma.
- Alvos de toque ≥ `layout.touchTarget`.

## 6. Pontos para o Tech Spec

- Origem dos três esperados (fundo do turno, dinheiro sem fundo, soma das formas eletrônicas) a partir de `Turno.formasPagamento`/`valorFundoCaixa`.
- Regra de distribuição do valor da maquininha entre PIX/cartões e destino do fundo que permanece (questões em aberto do PRD).
- Se o aviso "falta/sobra" em tempo real fica nesta versão ou apenas no resumo final (recomendado: ficar, é barato e reaproveita `Diferenca`).
