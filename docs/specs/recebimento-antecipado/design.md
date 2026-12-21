# Design Spec: Recebimento antecipado

Insumo para o Tech Spec. Baseado em `prd.md` (RF1 a RF15) e na **versão 1** do protótipo "Cobrar antecipado - 3 versões". Segue o design system (`src/styles/theme.ts` + `src/components/ui`); nenhum valor visual solto e **nenhum token novo**.

Superfície: o `EntradaVeiculoModal`, depois da entrada registrada. Hoje a etapa final é o `ReciboEntradaStep` (Comprovante Digital + "Concluir"). O recebimento antecipado entra como **uma nova etapa dentro do mesmo modal**, sem abrir um segundo modal por cima. É um ajuste de fluxo sobre uma tela já existente e uma tela nova guiada por protótipo aprovado, então não usa a skill `impeccable`: a composição vem do protótipo.

## 1. Telas e estados

### 1.1 Comprovante com o botão "Receber Antecipado" (RF1)

```
┌ Registrar entrada ──────────── ✕ ┐
│ ✓ Entrada registrada             │
│ empresa teste ...                │
│        Comprovante Digital       │
│        [ QR code ]               │
│        VER2H37 ...               │
│ ┌──────────────────────────────┐ │
│ │ Receber Antecipado           │ │  ← NOVO, Button variant="primary"
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ Concluir                     │ │  ← como hoje (secondary)
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

- O botão novo fica **acima** de "Concluir" e usa a variante principal, porque é a ação opcional que o operador veio buscar; "Concluir" segue como `secondary`, igual hoje.
- Perfil sem permissão (RF14): o botão não aparece e a tela fica idêntica à de hoje.
- Veículo que já tem valor antecipado (por exemplo, voltou ao comprovante depois de cobrar): o botão não aparece e o lugar dele mostra o selo de sucesso da seção 1.4.

### 1.2 Etapa "Cobrar antecipado" (versão 1 do protótipo)

Título do modal: **"Cobrar antecipado"**, com o botão voltar (`BackButton`) levando de volta ao comprovante (RF12). Uma coluna, no celular e no desktop (a largura é a do modal).

```
┌ ‹ Cobrar antecipado ─────────── ✕ ┐
│ Nº 8395 · [VER2H37]               │  ← ticket e placa (PlateDisplay), em linha
│                                   │
│ Por quanto tempo?                 │  ← legenda do grupo
│ ┌──────┬──────┬──────┬──────┐     │
│ │  1h  │  2h  │  3h  │  4h  │     │  ← tiles, até 4 por linha
│ │ R$ 5 │ R$10 │ R$15 │ R$20 │     │    (o 2h está selecionado)
│ ├──────┼──────┼──────┼──────┤     │
│ │  5h  │  6h  │Diária│      │     │
│ │ R$25 │ R$30 │ R$40 │      │     │
│ └──────┴──────┴──────┴──────┘     │
│                                   │
│ ┌ Até 2 horas ──────── R$ 10,00 ┐ │  ← resumo do período escolhido
│ │ Pode sair até 19:20           │ │
│ └───────────────────────────────┘ │
│                                   │
│ Forma de pagamento                │
│ ┌────────┬────────┐               │
│ │ 💵 Din.│ ◈ Pix  │               │  ← OptionGroup com ícones (como na saída)
│ ├────────┼────────┤               │
│ │ Crédito│ Débito │               │
│ └────────┴────────┘               │
│                                   │
│ ⓘ O carro continua no pátio. Se   │  ← InlineNotice neutro
│   passar das 19:20, o cliente     │
│   paga só a diferença na saída.   │
│                                   │
│ ┌ Receber R$ 10,00 no Pix ──────┐ │  ← Button primary, largura total
│ └───────────────────────────────┘ │
└───────────────────────────────────┘
```

**Detalhes**

- **Cabeçalho do veículo:** "Nº {sequencial}" em texto discreto (`textMuted`, mono, como o comprovante mostra o ticket) e a placa em `PlateDisplay`. Dá ao operador a certeza de que cobra o carro certo.
- **Períodos:** `OptionGroup` (rádios nativos) com `columns={4}` em qualquer largura. Cada tile mostra o **rótulo** ("1h", "2h", "Diária") e, embaixo, o **valor** ("R$ 5,00"). O valor entra no tile como segunda linha do rótulo e o `ariaLabel` repete tudo ("2 horas, R$ 10,00, pode sair até 19:20"). Com mais de 4 faixas, a grade quebra em novas linhas (RF2); a última linha fica alinhada à esquerda, sem esticar as opções restantes. Valor sem centavos desnecessários no tile só se couber; senão mantém `R$ 5,00`.
- **Rótulo do período:** minutos do servidor convertidos em horas ("60" → "1h", "120" → "2h"); faixa de diária sempre "Diária", com o selo de texto "Melhor valor" só se for a de menor custo por hora entre as faixas (como no protótipo). O selo é opcional: se complicar o tile no celular, sai (decisão no Tech Spec).
- **Resumo do período (`ResumoPeriodo`):** faixa de destaque abaixo da grade. Linha 1: "Até 2 horas" (ou "Diária") à esquerda e o valor em `fontSizes.lg`, `fontWeights.extrabold`, à direita. Linha 2: "Pode sair até 19:20" em `textMuted`. Quando o horário cai no dia seguinte: "Pode sair até 05:20 de amanhã". Fundo `surfaceMuted`, borda `border`, raio `md`. É o que o operador lê em voz alta para o cliente.
- **Forma de pagamento:** `OptionGroup` com ícones (os mesmos `DinheiroIcon`, `PixIcon`, `CreditoIcon`, `DebitoIcon` da saída) e **as formas que a empresa aceita** (mesma configuração da saída; ver Tech Spec). Ordem e rótulos iguais aos da saída. Pix vem selecionado quando aceito (protótipo); se a empresa não aceita Pix, a primeira forma aceita.
- **Aviso:** `InlineNotice` neutro, texto fixo com o horário da faixa escolhida (RF7). Sem ação.
- **Botão de confirmação:** `Button` primário, largura total, texto "Receber R$ 10,00 no Pix" / "Receber R$ 15,00 em dinheiro" / "Receber … no crédito" / "Receber … no débito". Fica **fixo no rodapé do modal** no celular (como o "Registrar entrada" do formulário), sempre visível sem rolar. O texto muda junto com a seleção e é anunciado (`aria-live="polite"` só no resumo, não no botão, para não falar duas vezes).

### 1.3 Estados da etapa

| Estado | Comportamento visual |
|--------|----------------------|
| Carregando tabela | Skeleton da grade (4 tiles + 3), do resumo e das formas; botão desabilitado com o texto "Receber"; região com `role="status"` e `aria-busy`, e texto escondido "Carregando valores…". |
| Tabela carregada | Estado padrão da seção 1.2, com o período padrão e a forma padrão já marcados (RF4, RF6). |
| Erro ao carregar / tabela vazia (RF13) | `ErrorBanner` (`role="alert"`) com "Não foi possível carregar os valores. Tente de novo." (ou "Esta tabela de preço não tem períodos para cobrar antecipado." quando vazia) e botão secundário "Tentar de novo". Sem botão de recebimento. O voltar continua disponível. |
| Meios de pagamento carregando / erro / vazio | Mesmos três estados do `PagamentoSaida` (skeleton, erro com "Tentar de novo", mensagem de nenhuma forma aceita). Sem forma não há como confirmar. |
| Enviando (RF9) | Botão desabilitado com o texto "Registrando recebimento…"; tiles e formas desabilitados; voltar e fechar travados (como o "Registrando..." da entrada). |
| Erro ao registrar (RF11) | `ErrorBanner` (`role="alert"`) no topo da etapa, com a mensagem do servidor em linguagem clara (ou "Não foi possível registrar o recebimento. Nada foi cobrado." quando a falha é de rede). Escolhas preservadas; o botão volta ao normal para tentar de novo. |
| Sem permissão (servidor recusa) | Mesmo banner, com a mensagem de permissão; sem tentar de novo automático. |
| Período com valor zero ou inválido | A faixa não aparece como escolhível (não se cobra R$ 0,00). |

### 1.4 Sucesso (RF10)

A etapa dá lugar a uma confirmação dentro do mesmo modal, sem tela nova de navegação:

```
┌ Cobrar antecipado ────────────── ✕ ┐
│        ✓                           │
│  Recebimento registrado            │
│  R$ 10,00 · Pix                    │
│  Pode sair até 19:20               │
│                                    │
│ ┌ Concluir ──────────────────────┐ │
└────────────────────────────────────┘
```

- Ícone de check em `success` sobre `successSoft`, título em `fontWeights.extrabold`, o valor e a forma em destaque e o horário em `textMuted`. Região `role="status"` para o leitor de tela anunciar.
- Uma única ação: "Concluir", que fecha o modal como o "Concluir" do comprovante (mesmo `onConcluir`). Não volta para a etapa de cobrança, para não permitir cobrança em duplicidade.
- Voltar ao comprovante não é oferecido depois de cobrar; o botão "Receber Antecipado" do comprovante, se o operador reabrir o veículo, não aparece (seção 1.1).

## 2. Componentes

**Reaproveitados:** `Modal` (título, voltar e rodapé fixo do `EntradaVeiculoModal`), `Button`, `BackButton`, `PlateDisplay`, `OptionGroup` (períodos e formas), `InlineNotice`, `ErrorBanner`, `Skeleton`, `VisuallyHidden`, os ícones de forma de pagamento da saída (`saidaIcons`) e o hook de meios de pagamento da saída (`useMeiosPagamento`) para listar só as formas aceitas pela empresa.

**Novos (específicos do fluxo de entrada, em `src/components/veiculos/RecebimentoAntecipado/`):**

| Componente | Papel |
|------------|-------|
| `RecebimentoAntecipadoStep` | A etapa: cabeçalho do veículo, períodos, resumo, formas, aviso e botão. |
| `ResumoPeriodo` | Faixa com período, valor e "Pode sair até". |
| `RecebimentoConfirmado` | Tela de sucesso da seção 1.4. |

Nada vai para `src/components/ui`: períodos e formas usam o `OptionGroup` existente. Se o tile precisar de duas linhas (rótulo + valor), a mudança é **dentro do `OptionGroup`** (ex.: o `label` aceitar um nó com segunda linha, já que hoje é só texto), mantendo os demais usos intactos; o Tech Spec decide entre isso e a variante `card` compacta.

## 3. Tokens usados (todos existentes)

| Uso | Token |
|-----|-------|
| Fundo do resumo do período | `colors.surfaceMuted`, borda `colors.border`, `radii.md` |
| Valor do resumo | `fontSizes.lg`, `fontWeights.extrabold`, `colors.text` |
| "Pode sair até", ticket, textos de apoio | `fontSizes.sm`, `colors.textMuted`, `fontFamilies.mono` no ticket |
| Selecionado (período e forma) | já resolvido pelo `OptionGroup` (`primary`, `accent`, `borderStrong`) |
| Sucesso | `colors.success` sobre `colors.successSoft` |
| Erro | `colors.danger` / `dangerSoft` via `ErrorBanner` |
| Espaçamentos | escala `space` (8, 16, 24); alvo de toque `layout.touchTarget` (44px) nos tiles e botões |
| Cores das formas | não são usadas aqui: as formas seguem o visual neutro do `OptionGroup`, como na saída |

## 4. Responsividade e acessibilidade

- **Celular (referência):** modal em tela cheia, grade de 4 colunas fixas, botão de confirmação fixo no rodapé, sem rolagem horizontal. Em telas de 320px, os tiles ficam com rótulo e valor em fonte `xs`/`sm`; o texto do valor nunca quebra no meio do número.
- **Tablet e desktop:** o modal mantém a largura atual; a grade continua em 4 colunas; nada se reorganiza em duas colunas.
- **Teclado:** setas movem a seleção nos dois grupos (rádios nativos), Tab vai dos períodos para as formas e para o botão; Esc e voltar seguem o comportamento do modal; foco inicial no período selecionado.
- **Leitor de tela:** legendas "Por quanto tempo?" e "Forma de pagamento"; cada tile se anuncia com período, valor e horário limite; o resumo é `aria-live="polite"` para anunciar a mudança de período; erros em `role="alert"`; sucesso em `role="status"`.
- **Sem depender de cor:** a seleção usa a marca do rádio e o contorno do `OptionGroup`, além da cor; a diária é identificada por texto.
- **Contraste e foco:** tokens do tema já cumprem WCAG 2.2 AA nos dois temas (claro e escuro).

## 5. Pontos em aberto para o Tech Spec

1. Como exibir rótulo + valor no tile (rótulo aceitar um nó ou variante `card` compacta), sem quebrar os outros usos do `OptionGroup`.
2. Período padrão quando não há faixa de 2h (sugestão: a faixa mais próxima de 120 minutos).
3. O selo "Melhor valor" da diária: manter ou remover (depende de como o tile fica no celular).
4. De onde vêm as formas aceitas (mesma configuração da saída) e o que mostrar quando a empresa só aceita uma forma.
5. Como o comprovante sabe que o veículo já tem valor antecipado para esconder o botão (a entrada recém-registrada não traz esses campos; vêm da listagem do pátio).
