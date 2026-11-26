# Design Spec: Pagamento via Pix no comprovante do cliente

Insumo para o Tech Spec. Baseado em `prd.md` (RF-01 a RF-09) e no layout de referência `murel-comprovante-pix.html` (estados `ticket`, `pix`, `pago`). Segue o design system (`src/styles/theme.ts` + `src/components/ui`); nenhum valor visual solto.

Uma superfície só: a página pública do comprovante (`ComprovantePublico`, rota `/comprovante/[token]`), que passa a ter **três telas** na mesma rota, sem recarregar: **Ticket → Pagar com Pix → Pago**.

## 0. Como o exemplo de referência se encaixa na página atual

O HTML de referência é a fonte do **conteúdo, da ordem e dos estados**. Os valores visuais (cores, fontes, raios) do exemplo já coincidem com o tema do projeto, então tudo vira token:

| Exemplo (HTML) | Token do projeto |
|---|---|
| `--faixa` #ffc20e | `colors.primary` |
| `--asfalto` #0e1729 / `--giz` #f4f1e8 | `colors.text` e `colors.background` no tema claro (ver cartão escuro, seção 3) |
| `--texto-suave` | `colors.textMuted` |
| `--linha` / `--borda-controle` | `colors.border` / `colors.borderStrong` |
| `--aviso-fundo` / `--aviso-texto` | `colors.warnSoft` / `colors.text` |
| `--confirmado` / `--confirmado-fundo` | `colors.success` / `colors.successSoft` |
| `--pix` / `--pix-halo` | `colors.pagamento.pix` / halo do ponto de status derivado da mesma cor (ver seção 3) |
| `--raio-*` 10/14/18/999 | `radii.md` / `radii.lg` / `radii.xl` / `radii.full` |
| Plus Jakarta Sans / JetBrains Mono | `fontFamilies.sans` / `fontFamilies.mono` |

**Chassi:** mantém o da página atual (`Screen` + `Column`, cabeçalho tracejado com `Logo`, moldura de celular em telas largas, tema claro/escuro). A página já tem PDF, "Como chegar" e "Ligar"; o exemplo mostra WhatsApp no lugar de "Ligar", e isso fica fora desta entrega (ver Pontos em aberto do PRD). O que o exemplo acrescenta, e esta spec cobre, é o bloco de Pix no ticket, a tela de Pix e a tela de Pago.

**Divergência consciente do exemplo:** o valor "até o momento" no exemplo é amarelo sobre branco (contraste insuficiente). Aqui continua `colors.text`, como no comprovante atual; o amarelo fica só como preenchimento do botão principal.

## 1. Telas e estados

### 1.1 Tela Ticket (a atual, com um bloco novo)

```
        [Logo]
  COMPROVANTE DE ENTRADA
  Empresa de Teste
  Endereço · (54) 99638-4141
┌───────────────────────────┐
│ ● Veículo no pátio  Nº 12 │
│  TEMPO DE PERMANÊNCIA     │
│        0h 07min           │
│  Valor até agora: R$ 5,00 │
│  Próxima faixa às 13:11…  │
│  ─────────────────────    │
│  Placa  │ Entrada         │
│  Veículo│ Categoria       │
└───────────────────────────┘
┌ ▇▇▇▇▇ cartão escuro ▇▇▇▇▇┐   ← NOVO (só com pagamento digital disponível)
│ [Pix] PAGAMENTO ANTECIPADO│
│ Pagando R$ 5,00 pelo Pix, │
│ a saída fica liberada até │
│ 13:26. Passou disso, só a │
│ diferença é cobrada.      │
│ [ Pagar R$ 5,00 com Pix ] │
└───────────────────────────┘
 [PDF] [Como chegar] [Ligar]
┌ Saída do veículo ─────────┐
│        QR  ·  CODE        │
└───────────────────────────┘
```

Posição: logo abaixo do cartão de dados e antes das ações, como no exemplo. O valor do bloco é o valor do pedido de Pix quando já existe; antes disso, o `valorAtual` do comprovante.

| Estado | Comportamento visual |
|--------|----------------------|
| Pagamento indisponível | Bloco não é renderizado; página idêntica à de hoje (RF-01). |
| Disponível | Bloco escuro com chip "Pix", texto explicativo e botão principal (`Button variant="primary"`, largura total). |
| Valor não sobe mais (`cobreAte` nulo) | Texto sem a frase "Passou disso, só a diferença é cobrada" (RF-02). |
| Gerando Pix (clique) | Botão desabilitado com texto "Gerando Pix..."; sem duplo envio (RF-03). |
| Erro ao gerar | `ErrorBanner` dentro do bloco ("Não foi possível gerar o Pix. Tente novamente.") e botão volta ao normal (RF-08). |
| Pix indisponível agora | Bloco substituído por aviso neutro: "Pix indisponível no momento. Você pode pagar na saída." (RF-08). |
| Já pago | O bloco some e o ticket mostra o selo "Pago" (seção 1.3, RF-09). |

### 1.2 Tela Pagar com Pix

```
 ←  Pagar com Pix
┌───────────────────────────┐
│  EMPRESA DE TESTE         │
│        R$ 5,00            │
│  Placa SUX7J06 · liberada │
│  até 13:26                │
│  (◷ Código vale por 09:42)│
└───────────────────────────┘
┌───────────────────────────┐
│ Copie o código e cole no  │
│ app do seu banco          │
│ ┌ 00020126580014BR.GOV… ┐ │
│ [ ⧉ Copiar código Pix ]   │
│ ── ou leia o QR em outro ─│
│        ▛▀▀▜ QR ▛▀▀▜       │
└───────────────────────────┘
┌ ● Aguardando pagamento ───┐
└───────────────────────────┘
```

Botão voltar (44px) leva ao Ticket sem cancelar o Pix; a consulta de status continua (RF-06).

| Estado | Comportamento visual |
|--------|----------------------|
| Aguardando | Cartão de status com ponto na cor `colors.pagamento.pix` pulsando devagar (animação desligada com `prefers-reduced-motion`); `role="status"` `aria-live="polite"`. |
| Código copiado | Texto do botão vira "Código copiado" por ~2,5 s e volta; anunciado por `aria-live`. |
| Cópia indisponível | Código continua visível e selecionável (`user-select: all`); o botão não falha em silêncio: mostra "Selecione e copie o código". |
| Contagem | `mm:ss` em mono com `tabular-nums`; a cada minuto é anunciada para leitores de tela (não a cada segundo). Nos últimos 60 s a pílula usa `colors.cautionSoft`. |
| Expirado | Contagem substituída por "Código expirado"; copia e cola e QR ficam esmaecidos e sem ação; o botão principal vira "Gerar novo código" (RF-05). |
| Erro persistente na consulta | Cartão de status passa a "Não conseguimos atualizar. Tentando de novo…" (`colors.caution`); volta ao normal sozinho (RF-08). |
| Limite de consultas | Sem mensagem ao cliente; só reduz o ritmo (RF-06). |

### 1.3 Tela Pago

```
┌───────────────────────────┐
│          (✓)              │
│   Pago · saída liberada   │
│  Saia até 13:26 sem pagar │
│  mais nada.               │
│  Tempo restante    13 min │
│  ▓▓▓▓▓▓▓▓▓░░░             │
└───────────────────────────┘
┌ Mostre na saída  [PAGO] ──┐
│       QR  (borda verde)   │
│        ZARJ48TV           │
└───────────────────────────┘
┌ RECIBO ───────────────────┐
│ Valor            R$ 5,00  │
│ Forma             ■ Pix   │
│ Pago em       24/11·12:19 │
│ Placa            SUX7J06  │
│ ID Pix        E2E…        │
└───────────────────────────┘
 Passou das 13:26? Sem problema…
 [Baixar recibo]  [Ver ticket]
```

| Estado | Comportamento visual |
|--------|----------------------|
| Confirmado | Ícone de check em círculo `successSoft`, título em `colors.success`. Foco move para o título ao entrar (RF-07). |
| Tempo restante | Barra de progresso (`role="progressbar"`) em `colors.success` sobre trilho `surfaceMuted`; atualizada a cada minuto. |
| Passou do horário | Título vira "Pago · passou do horário liberado"; aviso explica que a saída cobra só a diferença; barra zerada em `colors.caution`. |
| Reabertura depois de pago | Abre direto nesta tela (RF-07). O botão "Ver ticket" mostra o Ticket, que agora traz o selo "Pago". |
| Sem horário limite (`cobreAte` nulo) | Mostra "Saída liberada" sem contagem nem barra e sem o aviso de diferença. |
| "Baixar recibo" | Só aparece se o back/PDF cobrir o pagamento (Pontos em aberto do PRD); caso contrário a ação some e "Ver ticket" ocupa a largura toda. |

### 1.4 Estados da página inteira

Mantêm-se os atuais (carregando com `Skeleton`, "Comprovante não encontrado", "Não foi possível carregar" com "Tentar novamente"). Ticket encerrado durante o pagamento cai em "Comprovante não encontrado" (RF-08).

## 2. Componentes

**Reaproveitados (sem mudança):** `Logo`, `PlateDisplay`, `QrCode`, `Skeleton`, `Button`, `ErrorBanner`, `StatusBadge` (selo "Pago" no ticket, se couber a variante `success`), e os estilos de `ComprovantePublico.styles.ts` (`Screen`, `Column`, `Top`, `Card`, `ExitCard`, `Actions`, `Footnote`, `Message`).

**Novos, em `src/components/veiculos/ComprovantePublico/` (específicos desta página):**
- `PagamentoPixCard`: o cartão escuro do ticket (chip, texto, botão).
- `PagamentoPixTela`: tela "Pagar com Pix" (barra de topo, valor, copia e cola, QR, status).
- `PagamentoConfirmado`: tela "Pago" (sucesso, QR com selo, recibo, aviso).
- `ContagemValidade`: contagem regressiva acessível (anuncia por minuto).
- Estilos próprios em `PagamentoPix.styles.ts`.

**Novos no design system (`src/components/ui`):**
- `QrCode` ganha variante/prop de destaque (`$destaque="pago"`: contorno `colors.success`) e tamanho menor (150px) para o QR do Pix. O QR do Pix é um BR Code: precisa de margem de silêncio e correção de erro adequadas ao tamanho do código (decidir no Tech Spec); fundo branco fixo como hoje.
- `Button`: nenhuma variante nova; usa `primary` e `secondary` existentes.

## 3. Tokens usados e a criar

Existentes: `colors.text`, `textMuted`, `background`, `surface`, `surfaceMuted`, `border`, `borderStrong`, `primary`, `onPrimary`, `success`, `successSoft`, `warnSoft`, `caution`, `cautionSoft`, `danger`, `pagamento.pix`; `space[1]` a `space[5]`; `fontSizes.xs` a `xxl`; `fontWeights.semibold` a `extrabold`; `radii.md`, `lg`, `xl`, `full`; `layout.touchTarget`.

**Tokens a criar em `theme.ts` (nos dois temas):**

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `colors.surfaceInverse` | `#0E1729` (asfalto) | `#0E1729` | Fundo do cartão "Pagamento antecipado". No escuro, cartão com `border` para destacar da `surface`. |
| `colors.onSurfaceInverse` | `#F4F1E8` (giz) | `#F4F1E8` | Texto sobre `surfaceInverse`. |
| `colors.onSurfaceInverseMuted` | `#C9CFDB` | `#C9CFDB` | Corpo e rótulos sobre `surfaceInverse` (≥ 4,5:1). |

Justificativa: o cartão escuro tem de ser asfalto nos dois temas; inverter `text`/`background` ficaria giz no tema escuro. `pagamento.pix` (#32BCAD) sobre asfalto passa; sobre branco não serve como texto, por isso aparece só como chip sobre asfalto, ponto de status e marcador do recibo (elementos não textuais, com texto ao lado).

Tipografia (sem tokens novos): valor do Pix `fontSizes.xxl` + `extrabold`; tempo `fontSizes.xl` ×2 já existente; códigos (copia e cola, ticket, ID Pix) `fontFamilies.mono`; rótulos em caixa alta mono `xs` com `letter-spacing` do `Eyebrow`.

## 4. Responsividade e acessibilidade

- **Mobile first:** coluna única de até 480px; em telas largas mantém a moldura de celular de hoje. As três telas cabem sem rolagem horizontal a partir de 320px; o copia e cola quebra a linha (`overflow-wrap: anywhere`).
- **Navegação entre telas:** estado em memória (sem mudar a rota), mas o botão voltar do navegador na tela Pix retorna ao Ticket (histórico de uma entrada). Ao trocar de tela: rolar ao topo e mover o foco para o título da tela.
- **Alvos de toque:** botões de 52px e voltar 44px (`layout.touchTarget`).
- **Status:** "Aguardando pagamento", "Código expirado" e "Pago" são `role="status"`/`aria-live="polite"`; o horário de liberação é sempre texto, nunca só cor ou barra.
- **Contraste:** textos sobre o cartão escuro com `onSurfaceInverse(Muted)`; botão amarelo com `onPrimary`; erros com ícone + `colors.danger`, nunca só cor.
- **Movimento:** pulso do ponto de status, preenchimento da barra e entrada das telas respeitam `prefers-reduced-motion`.
- **Tema:** as três telas funcionam nos temas claro e escuro conforme o aparelho; o QR segue com fundo branco fixo para leitura.
- **Impressão:** fora de escopo (a página tem PDF próprio).
- **Segundo plano:** ao ocultar a aba a contagem continua correta (calculada pela hora de expiração, não por contador de setInterval acumulado).

## 5. Perguntas para o Tech Spec

- Formato exato dos campos do bloco `pagamentoDigital` e da resposta do pedido de Pix (PRD, riscos).
- Intervalo de atualização na tela Pix e fora dela, e recuo quando limitado.
- Gerar o QR do Pix no cliente a partir do copia e cola (`lib/qr`) ou usar imagem vinda do back.
- Se o recibo do Pix terá PDF próprio ou reaproveita `reciboPdf`.
