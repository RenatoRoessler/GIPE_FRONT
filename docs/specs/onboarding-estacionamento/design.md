# Design Spec: Primeiro acesso do estacionamento

Insumo para o Tech Spec, a partir de `prd.md`. A referência visual é `prototipo.html`; este arquivo registra só a tradução para o design system e as diferenças.

## Composição
Tela cheia, sem o menu do sistema, coluna única centralizada (largura máxima de 430px, como no protótipo, também no computador). Ação principal no fim da tela.

- **Início:** marca, título, texto de apoio, barra de progresso e os 4 itens (feito, atual, pendente, opcional), botão "Continuar: <próximo passo>" e link do WhatsApp.
- **Passos:** topo com voltar, "PASSO N DE 4" e barra; título; conteúdo; botão principal.
- **Sair:** link discreto "Fazer depois" na tela inicial. Não existe no protótipo; é necessário para o RF1.

## Estados
| Estado | O que aparece |
|---|---|
| Carregando | `Skeleton` no lugar do conteúdo |
| Erro ao carregar | `ErrorBanner` e "Tentar novamente" |
| Salvando | botão desabilitado, "Salvando…" |
| Erro ao salvar | `ErrorBanner` acima do botão; o digitado permanece |
| Campo inválido | mensagem no próprio campo |
| Conectada | `StatusBadge`, "Desconectar" com `ConfirmDialog` e a chave Recebimento Digital |
| Concluído | aviso "Pátio aberto" e "Ir para o pátio" |

## Componentes e tokens
Reaproveitados: `Logo`, `Button`, `Link`, `Text`, `Switch`, `Input`, `ProgressBar`, `StatusBadge`, `Skeleton`, `ErrorBanner`, `ConfirmDialog`.
Novos, de feature: moldura do passo, item de etapa, faixas e simulador compactos.
Cores, fontes e raios vêm de `theme.ts`; os valores soltos do protótipo não são copiados. O foco usa o token `focus`. Temas claro e escuro seguem a preferência do usuário (o protótipo mostra só o escuro).
