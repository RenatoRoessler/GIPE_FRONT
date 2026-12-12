# Design Spec: Gorjeta Digital no Recibo da Saída

Insumo para o Tech Spec. Baseado em `prd.md` (RF1 a RF12). Segue o design system (`src/styles/theme.ts` + `src/components/ui`); nenhum valor visual solto. Duas superfícies: a página pública do recibo (`/recibo/[token]`, cliente, celular) e a tela de Configurações (administrador/gerente).

## 0. Reaproveitamento (nada novo no tema)

A tela de pagar com Pix do comprovante de entrada já resolve quase tudo que a gorjeta precisa. A gorjeta reaproveita, em vez de recriar:

| Necessidade | Reaproveita | Observação |
|---|---|---|
| Cartão escuro de destaque | `colors.surfaceInverse` / `onSurfaceInverse` / `onSurfaceInverseMuted` (usado no pagamento antecipado) | Mesmo cartão do comprovante de entrada, para o cliente reconhecer o padrão. |
| Copia-e-cola, QR, contagem de validade, status "Aguardando pagamento" | `PagamentoPixTela` (`CopiaECola`, `QrCode`, `ContagemValidade`, `CartaoStatus`, botão que vira "Código copiado") | Hoje o texto é do ticket (placa, "saída liberada até"). A tela precisa aceitar título e legenda por props, para servir às duas features. É uma extração, não um componente novo. |
| Chips de valor | `QuickAmountChips` (rádios nativos, já usado com "Exato / R$ 250 / Outro") | Opções vêm do back; "Outro" é acrescentado pelo front. |
| Campo de valor livre | `CampoValor` (prefixo "R$", máscara, teclado numérico próprio no celular) | Mostrado só quando "Outro" está marcado. |
| Confirmação de pagamento | Padrão de `PagamentoConfirmado` (selo verde `success` + valor) | Texto e ícone próprios da gorjeta. |
| Erros e avisos | `ErrorBanner`, `InlineNotice`, `Skeleton` | |
| Chave em Configurações | `Switch` via `SwitchField`, com `Linha`/`Efeito` do `ConfiguracaoEntradaForm` | Nova seção "Gorjeta" no mesmo formulário. |

**Único token faltante:** nenhum. O halo e o ponto de status usam as cores já existentes (`pagamento.pix`, `success`, `warn`).

## 1. Recibo público: onde a gorjeta entra

O recibo ganha **duas telas na mesma rota, sem recarregar**: **Recibo → Gorjeta Pix** (mesma mecânica do ticket: o Pix substitui a tela e o botão "voltar" retorna ao recibo). O estado "gorjeta paga" vive dentro do recibo, não é uma tela.

### 1.1 Recibo com o bloco de gorjeta

```
        [Logo]
   RECIBO DE SAÍDA
   Empresa de Teste
┌ Slip (como hoje) ─────────┐
│ placa · tempos · total    │
└───────────────────────────┘
┌▇▇▇ cartão escuro ▇▇▇▇▇▇▇▇┐   ← NOVO, entre o Slip e as ações
│ GORJETA PARA O OPERADOR   │
│ Gostou do atendimento do  │
│ Marcos? Agradeça por Pix. │
│                           │
│ (R$ 1) (R$ 2) (R$ 5)(Outro)│
│                           │
│ [  Dar gorjeta de R$ 2 ]  │
│ O valor vai direto para o │
│ estacionamento e o operador│
└───────────────────────────┘
 [Baixar PDF] [Imprimir] [Solicitar nota]
```

Posição: logo depois do Slip e antes das ações, para ser visto sem rolar no celular, sem competir com o total pago.

| Estado do bloco | Quando | Comportamento visual |
|---|---|---|
| Oculto | `gorjeta` nulo ou `disponivel: false` sem gorjeta escolhida | Página idêntica à de hoje (RF8). |
| Escolha | disponível, nenhuma escolha | Chips com as sugestões do back + "Outro". Nenhum chip vem marcado; o botão principal fica desabilitado até haver valor válido ("Escolha um valor"). |
| Outro | chip "Outro" marcado | `CampoValor` aparece abaixo dos chips, com foco e ajuda "Entre R$ 1,00 e R$ 100,00" (limites do back). Valor fora da faixa: erro do campo com os limites; botão desabilitado (RF3). |
| Gerando | clique em confirmar | Botão desabilitado com "Gerando Pix..."; sem duplo envio. |
| Pendente (escolhida, com Pix) | volta à página com gorjeta status 1 e Pix ainda válido | O bloco vira um resumo "Gorjeta de R$ 2,00 aguardando pagamento" com botão "Continuar pagando" (abre a tela do Pix) e link "Escolher outro valor" (RF6). |
| Pix expirado | validade passou | Texto "Este código expirou" e botão "Gerar novo código" (mesma regra da tela de Pix do ticket). |
| Sem conta de recebimento | back devolveu `pixCopiaCola` nulo | `InlineNotice` neutro: "Não conseguimos gerar o pagamento agora. Tente de novo mais tarde.", chips continuam disponíveis para escolher de novo (RF7). Nunca `ErrorBanner` vermelho: não é falha do cliente. |
| Erro | 400 do provedor, 429, rede | `ErrorBanner` no bloco ("Não foi possível gerar o Pix. Tente novamente.") e botão volta ao normal. Para 429, texto "Muitas tentativas. Aguarde um instante." (RF9). |
| Paga | status 2 | Cartão claro com selo `success`: "Gorjeta de R$ 2,00 enviada ao Marcos. Obrigado!" Sem chips nem botão (RF5, RF8). Também vale com a chave desligada depois (`disponivel: false` + gorjeta paga). |
| Prazo encerrado, sem gorjeta paga | `disponivel: false` | Bloco oculto. |

Textos usam o **primeiro nome** que o back devolve (`operador`), em caixa de título. Texto de apoio fixo sob o botão: "O valor vai direto para o estacionamento e o operador." (sem citar o percentual do Murel: a regra é do back e pode mudar).

### 1.2 Tela Gorjeta Pix

Mesma estrutura da tela "Pagar com Pix" do ticket (barra com voltar + título, cartão do valor, cartão do código, cartão de status):

```
 ←  Gorjeta por Pix
┌───────────────────────────┐
│ PARA O MARCOS             │
│        R$ 2,00            │
│ Recibo da placa SUX7J06   │
│ ⏱ Código vale por 29:41   │
└───────────────────────────┘
┌───────────────────────────┐
│ Copie o código e cole no  │
│ app do seu banco          │
│ ▒ 0002010102…  ▒          │
│ [ Copiar código Pix ]     │
│ ── ou leia o QR em outro ─│
│        [ QR ]             │
└───────────────────────────┘
 ● Aguardando pagamento
```

- Título da tela recebe o foco ao abrir (leitores de tela anunciam a mudança), como no ticket.
- Ponto de status: `pix` enquanto aguarda; `alerta` se a consulta falhar ("Não conseguimos atualizar. Tentando de novo…"); `parado` se expirou.
- Expirou: código e QR apagados, botão passa a "Gerar novo código" (repete o mesmo valor, o back devolve novo Pix).
- Quando o status vira Paga, a tela fecha sozinha e o recibo mostra o estado "Paga" (sem clique, RF5). Um aviso anunciado ao leitor de tela ("Gorjeta paga. Obrigado!") acompanha a troca.
- Voltar leva ao recibo no estado "Pendente" (1.1).

## 2. Configurações: chave da gorjeta digital

Nova seção "Gorjeta" no formulário de Configurações, depois de "Recebimento", no mesmo padrão `Fieldset` → `Legenda` → `Linha` (switch + texto de efeito):

```
Gorjeta
┌─────────────────────────────────────────┐
│ [○─] Gorjeta digital                    │
│ O cliente pode dar gorjeta ao operador  │
│ pelo recibo da saída, pagando por Pix.  │
│ O valor vai para a conta de recebimento │
│ do estacionamento, com uma parte        │
│ retida pelo Murel.                      │
└─────────────────────────────────────────┘
```

| Estado | Comportamento |
|---|---|
| Padrão | Switch desligado por padrão; segue o botão "Salvar" do formulário e o aviso "Alterações não salvas" (mesma mecânica dos outros switches). |
| Somente leitura | Perfis sem permissão veem o estado com `StatusBadge` "Somente leitura" na legenda; switch desabilitado. |
| Sem conta de recebimento conectada | Aviso `InlineNotice` abaixo do switch: "Para o cliente pagar a gorjeta, conecte uma conta em Receber pagamento online." O switch continua editável: ligar não depende da conta, só o Pix. |
| Salvando / erro | Como os demais campos: botão "Salvando…" e `ErrorBanner` com a mensagem da API. |

Preservação (RF11): é regra de dado, sem estado visual. Ligar ou desligar outras opções nunca muda o switch da gorjeta; ao recarregar a página, ele mostra o valor salvo.

## 3. Tokens usados

- Cartão escuro e textos sobre ele: `colors.surfaceInverse`, `onSurfaceInverse`, `onSurfaceInverseMuted`.
- Botão principal: `Button variant="primary"` (preenchimento `primary`, texto `onPrimary`).
- Sucesso (gorjeta paga): `colors.success`, `successSoft`, `onSuccess`.
- Status do Pix: `colors.pagamento.pix`, `warn`/`warnSoft`, `steel`.
- Erro: `colors.danger`, `dangerSoft` (via `ErrorBanner`).
- Espaços: escala `space` (8/16/24); alvo de toque dos chips e botões: `layout.touchTarget` (44px).
- Tipografia: `fontFamilies.sans`; valor da gorjeta em `fontSizes.xxl` com `fontWeights.extrabold`; código copia-e-cola em `fontFamilies.mono`.
- Raios: `radii.lg` / `radii.xl` nos cartões; `radii.full` nos chips.

## 4. Responsividade e acessibilidade

- **Mobile primeiro:** a coluna do recibo já é estreita; chips quebram para a linha de baixo se faltar largura (nunca rolagem horizontal); botão principal em largura total; moldura de celular em telas largas, como o recibo atual.
- **Teclado:** "Outro" usa o teclado numérico próprio (`CampoValor`) no celular; ao marcar "Outro", o foco vai para o campo.
- **Leitor de tela:** chips são rádios nativos com legenda ("Valor da gorjeta"); erro do campo ligado por `aria-describedby`; trocas de estado (gerando, paga, expirou) anunciadas em região `role="status"`; falhas em `role="alert"`.
- **Contraste:** textos sobre o cartão escuro usam apenas os tokens `onSurfaceInverse*`; amarelo `primary` só como preenchimento do botão (nunca texto).
- **Impressão/PDF (RF12):** o bloco de gorjeta e a tela de Pix ficam fora da impressão e do PDF (ocultos em `@media print`; o gerador de PDF não os inclui).
- **Tema claro/escuro:** o cartão escuro é o mesmo nos dois temas (token existente); o estado "Paga" usa `surface` + `success`, legível nos dois.

## 5. Componentes

| Componente | Tipo | Onde |
|---|---|---|
| `GorjetaRecibo` (bloco: escolha, pendente, paga, avisos) | Novo, da feature | junto do `ReciboPublico` |
| `GorjetaPixTela` | Extração: `PagamentoPixTela` com título/legenda/voltar por props, usada pelas duas features | junto do `ComprovantePublico` |
| `QuickAmountChips`, `CampoValor`, `Switch`, `InlineNotice`, `ErrorBanner`, `QrCode`, `Button`, `StatusBadge` | Existentes (`src/components/ui`) | reaproveitados |
| Seção "Gorjeta" no `ConfiguracaoEntradaForm` | Alteração | Configurações |

## 6. Pontos para o Tech Spec decidir

- Como extrair `PagamentoPixTela` sem quebrar o comprovante de entrada (props de título/legenda e textos de ação).
- Intervalo de consulta do recibo enquanto a gorjeta está pendente (o back confirma por webhook ou por conferência a cada poucos minutos) e quando parar (paga, expirada ou tela fechada).
- Se `GET /Configuracao` já expõe o estado da conta de recebimento para o aviso da seção 2, ou se o aviso reaproveita a consulta de `Recebimento/conexao`.
