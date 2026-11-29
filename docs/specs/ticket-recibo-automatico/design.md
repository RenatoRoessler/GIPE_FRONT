# Design Spec: Recibo automático no ticket digital

Insumo para o Tech Spec. Baseado em `prd.md` (RF1 a RF9). Segue o design system (`src/styles/theme.ts` + `src/components/ui`); nenhum valor visual solto.

A superfície é a página pública do comprovante (`ComprovantePublico`, rota `/comprovante/[token]`). A feature é quase toda invisível: a verificação roda em segundo plano e só aparece na interface em **dois desfechos**: a ida ao recibo e a mensagem de saída sem valor.

## 1. Telas e estados

| Situação | O que o cliente vê |
|---|---|
| Veículo no pátio (RF2) | A tela atual, sem nenhum indicador de verificação. Nada de spinner, "atualizando…" ou contador. |
| Saída com recibo (RF3) | Troca imediata para a página do recibo (`ReciboPublico`), a mesma do QR do recibo. Sem tela intermediária. |
| Saída sem valor (RF4) | Tela "Saída registrada" (seção 1.1), no lugar do ticket. |
| Ticket não encontrado, saída já feita (RF9) | Antes de qualquer erro, o carregamento continua (esqueleto atual) até a situação responder. Depois cai em um dos dois desfechos acima. |
| Ticket não encontrado e sem saída (RF7, RF9) | "Comprovante não encontrado", como hoje. |
| Falha de rede ou limite de consultas (RF8) | Nada muda na tela; a verificação tenta de novo na próxima rodada. |

### 1.1 Tela "Saída registrada" (saída sem valor)

Mesmo chassi da página (`Screen` + `Column`, moldura de celular em telas largas), reaproveitando `Message` (conteúdo centralizado) e o `Top` com `Logo` e empresa, para o cliente reconhecer onde está.

```
        [Logo]
  COMPROVANTE DE ENTRADA
  Empresa de Teste
┌───────────────────────────┐
│          (✓)              │
│     Saída registrada      │
│  Saída registrada às 13:26│
│  Não há valor a pagar,    │
│  então não há recibo.     │
│  Placa  SUX7J06           │
└───────────────────────────┘
```

- Ícone de check em círculo `colors.successSoft`, traço `colors.success` (mesmo padrão do selo "Pago" do Pix).
- Título `h1` "Saída registrada" (`fontSizes.lg`, `bold`).
- Linha principal: **"Saída registrada às {horário}"**, texto fixo da regra de negócio (RF4). Horário em mono com `tabular-nums`, `colors.text`.
- Linha de apoio em `colors.textMuted`: "Não houve cobrança, por isso não há recibo." Sem citar tolerância, mensalista ou convênio (o front não sabe qual foi o motivo).
- Placa com `PlateDisplay size="sm"`, para reforçar de qual veículo é.
- Sem botões: não há ação possível. Sem QR de saída (o veículo já saiu).
- Acessibilidade: o bloco é `role="status"` e o foco vai para o título ao aparecer (a troca de tela é automática e o leitor de tela precisa anunciá-la).

## 2. Transição para o recibo

- A troca é feita no lugar (substitui a entrada do histórico), então o "voltar" do celular não retorna ao comprovante (RF3).
- Para evitar piscar o ticket enquanto a página do recibo carrega, a página mostra o carregamento atual (`Carregando`, com `aria-busy`) a partir do momento em que a saída é detectada até a navegação concluir.
- Sem animação própria; o recibo tem o seu esqueleto de carregamento.
- Se o cliente estiver na tela de Pix, a ida ao recibo também a substitui por inteiro.

## 3. Componentes

**Reaproveitados:** `Logo`, `PlateDisplay`, `Skeleton`, e os estilos de `ComprovantePublico.styles.ts` (`Screen`, `Column`, `Top`, `Eyebrow`, `Company`, `Card`, `Message`).

**Novo, em `src/components/veiculos/ComprovantePublico/` (específico desta página):**
- `SaidaRegistrada`: tela da seção 1.1, usando `Page` e estilos já existentes. O selo de check circular reaproveita o padrão visual do `SeloPago`; se o estilo ficar duplicado, extrair para `PagamentoPix.styles.ts` ou ao design system.

**Design system (`src/components/ui`):** nenhum componente novo.

## 4. Tokens

Todos existentes: `colors.text`, `textMuted`, `success`, `successSoft`, `surface`, `border`; `space[1]` a `space[5]`; `fontSizes.lg`; `fontWeights.bold`; `fontFamilies.mono`; `radii.full`. **Nenhum token novo.**

## 5. Responsividade e acessibilidade

- Mobile first, coluna única de até 480px; em telas largas mantém a moldura de celular. Sem rolagem horizontal a partir de 320px.
- Ao entrar na tela "Saída registrada": rolar ao topo e mover o foco para o título.
- Nenhuma mensagem ou anúncio é gerado pela verificação em si (sem `aria-live` enquanto o veículo está no pátio).
- O horário é sempre texto; estado nunca só por cor.
- Temas claro e escuro conforme o aparelho; sem movimento novo (nada a respeitar de `prefers-reduced-motion`).

## 6. Perguntas para o Tech Spec

- Como o front descobre o endereço do recibo a partir do token do recibo (mesma rota do QR do recibo).
- Onde mora a verificação (hook próprio, separado do que já consulta o comprovante e o Pix), e como ela compartilha o ritmo de 5 s com a confirmação do Pix.
- Como detectar interação (toque e rolagem) sem custo de desempenho, e como testar os temporizadores.
- Formato do horário da saída (hora só ou data e hora) e fuso: pendente do produto.
