# Design Spec: Área do Mensalista

PRD: [prd.md](prd.md). Referência: protótipo `Área do Mensalista.html`. O protótipo é a decisão visual já tomada; esta spec o traduz para o design system, sem propor outro layout.

## Direção
- App do cliente, claro como o ticket público: **tema claro fixo** (`lightTheme`), sem seguir o tema das telas internas, como no `ComprovanteDigital`.
- Amarelo (`primary`) só na ação principal e na aba atual.
- Placas desenhadas como placas; placas, horários e códigos em `fontFamilies.mono`.

## Layout e responsividade
- Celular: coluna única em tela cheia, navegação inferior fixa respeitando a área segura.
- Entre `breakpoints.sm` e `md`: a mesma coluna (`layout.appClienteWidth`) centralizada sobre `surfaceInverse`.
- Web (a partir de `md`): menu lateral (`layout.sideNavExpandedWidth`) com a marca, conteúdo até `layout.contentMaxWidth` e cartões em grade. Formulários, PIX e comprovante ficam estreitos; telas de acesso, centralizadas. Sem moldura de celular nem painel lateral do protótipo.
- Funciona a partir de 360px sem rolagem horizontal. Alvos de toque de pelo menos `layout.touchTarget`.

## Tradução de cores
| Protótipo | Token |
|---|---|
| giz (fundo) / branco (cartão) | `background` / `surface` |
| asfalto (texto, seleção) / suave | `text` / `textMuted` |
| faixa | `primary` + `onPrimary` |
| linha / borda | `border` / `borderStrong` |
| ok, atenção, erro | `success`/`successSoft`, `warnSoft` + `warn`, `danger`/`dangerSoft` |
| selo Mensalista / Avulso | `cliente.mensal` / `cliente.avulso`, texto sempre asfalto |
| links azuis | `link` (asfalto no tema claro), sublinhado |

Divergências do protótipo, por contraste e consistência: links e selos de tipo seguem o tema, e o texto mínimo é `fontSizes.xs` (12px), inclusive nos rótulos da navegação.

## Componentes
**Reaproveitar** (`src/components/ui`): `Logo`, `Button`, `Input`, `Checkbox`, `OptionGroup` ou `Tabs` segmentada (PF/PJ e período), `Card`, `StatusBadge`, `PlateDisplay`, `QrCode`, `InlineNotice`, `ErrorBanner`, `Skeleton`, `Toast`, `ConfirmDialog` (sair), `PasswordRequirements`.

Também reaproveitar a lógica de máscara de documento (`src/lib/documento.ts`) e o que servir do pagamento PIX do ticket público (`ComprovantePublico`).

**Criar** (próprios da área, em `src/components/area-mensalista`):
- `AppShell`: coluna, fundo e navegação.
- `NavCliente`: 5 abas (Início, Contratos, Utilização, Pagamentos, Conta), aba atual com pílula `primary`, contador em `danger` na aba Pagamentos, `aria-current`.
- `TicketPatio`: selo, placa grande, QR e código, entrada, permanência, ticket, prisma, valor e aviso de próxima faixa.
- `CartaoContrato`, `LinhaPassagem`, `CartaoCobranca`, `ListaDados` (rótulo e valor com divisória tracejada; usar `InfoCard` se cobrir o caso).

## Telas e estados
Em toda tela com dados: carregamento com `Skeleton` no formato do conteúdo; erro com `ErrorBanner` e "Tentar novamente". Atualização automática que falha mantém os dados anteriores e avisa discretamente.

| Tela | Composição | Estados específicos |
|---|---|---|
| Login | Logo, PF/PJ, documento, senha, "Manter conectado", Entrar, Esqueci | enviando; erro genérico; bloqueio por 15 min |
| Criar / redefinir senha | quem é o acesso (mascarado), senha, repetir | link inválido, usado ou vencido, com saída para o login |
| Esqueci a senha | PF/PJ, documento, Enviar link | confirmação neutra |
| Início | saudação, aviso de mensalidades, tickets | sem carro no pátio, com atalho para Utilização; vários carros empilhados |
| Contratos | grupos por estacionamento | sem contratos |
| Detalhe | no pátio, mensalidade, contrato, veículos, outros contratos | sem cobrança aberta; inativo; contrato não encontrado |
| Comprovante | `TicketPatio` | saída registrada: informar e levar à Utilização |
| Contrato aceito | texto com quebras preservadas, versão, data, hash | — |
| Utilização | 3 períodos, 2 totais, dias | sem passagens; aviso de lista limitada |
| Pagamentos | em aberto, histórico | nada em aberto; pagamento indisponível ou com data de abertura |
| PIX | valor, QR, copia e cola, expiração | gerando; aguardando; copiado; falha ao copiar; expirado; cancelado; pago depois da baixa |
| Pago | confirmação, valor, forma, próximo vencimento | — |
| Conta | dados mascarados, Trocar senha, Sair | confirmação de saída |
| Trocar senha | atual, nova, repetir | senha atual errada; sucesso com Toast |

**Gestão (telas internas, tema atual):** na ficha do mensalista, ação "Enviar acesso ao app" com o resultado em `Toast`; no cadastro, `InlineNotice` quando o documento já está em uso.

## Acessibilidade
- Situação sempre em texto; a cor só reforça.
- Erros ligados aos campos; confirmações e mudança do PIX anunciadas (`role="status"`).
- Ao navegar, foco no título da tela. QR Code com rótulo e código em texto.
- Tela do ticket mantém o aparelho aceso (`useWakeLock`).
