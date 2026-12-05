# Design Spec: Receber pagamento online (Mercado Pago)

Insumo de UI/UX para o Tech Spec, a partir de `prd.md`. Não há tela nova: é uma seção em Configurações, com layout já definido pela referência `docs/specs/Captura de tela 2026-12-05 152009.png`.

## Posição
Abaixo do cartão de configurações atual, na mesma coluna (`max-width` de 560px), fora do formulário: conectar a conta não depende do botão Salvar.

## Composição
1. Título (`Text variant="heading" as="h2"`): "Receber pagamento online".
2. Apoio (`Text variant="muted"`): "O cliente paga Pix ou cartão pelo ticket digital e o dinheiro cai direto na sua conta. Escolha uma."
3. Cartão do provedor (`radii.lg`, padding `space[4]`):
   - Quadrado com ícone de cartão (decorativo), nome "Mercado Pago" em destaque e "Pix e cartão pelo ticket · taxa conforme seu plano MP" em `muted`.
   - `Button variant="secondary"` em largura total: "Conectar Mercado Pago".

## Estados
| Estado | O que aparece |
|---|---|
| Carregando | `Skeleton` do tamanho do cartão |
| Erro na consulta | `ErrorBanner` e "Tentar novamente", só nesta seção |
| Desconectado | Botão "Conectar Mercado Pago" |
| Abrindo o Mercado Pago | Botão desabilitado, "Abrindo o Mercado Pago…" |
| Falha ao iniciar | `ErrorBanner` no cartão; o botão volta |
| Conectado | `StatusBadge` "Conectada" e botão "Desconectar" (`secondary`), com `ConfirmDialog` antes de agir |
| Sem permissão ou provedor indisponível (e desconectado) | A seção não aparece |

## Retorno da autorização
- **Sucesso:** `Modal` curto (`fullScreenOnMobile={false}`, título centralizado) "Mercado Pago conectado", texto "Seus clientes já podem pagar pelo ticket digital." e botão "Entendi".
- **Conectou, mas não ligou o recebimento online:** mesmo `Modal`, com o aviso "A conta foi conectada, mas não conseguimos ligar o recebimento online." e o botão "Tentar novamente".
- **Erro ou cancelamento:** `ErrorBanner` no cartão: "Não foi possível conectar o Mercado Pago. Tente novamente."

## Componentes e tokens
Reaproveitados: `Text`, `Button`, `Modal`, `StatusBadge`, `Skeleton`, `ErrorBanner`. Novo, de feature: `RecebimentoOnline`. Nenhum token novo.
