# Tech Spec: Usabilidade e Layout do Caixa e do Financeiro

## Referências
- PRD: ./prd.md
- Design: seção "Design" abaixo (via skill claude-design). Não existe `design.md` separado: as decisões visuais deste documento são a spec de design.
- Escopo desta versão: RF1–RF5 e RF7–RF12. **RF6 e RF13 (passadas no caixa aberto e na lista de lançamentos com dados) ficam fora**: dependem de conta/ambiente de homologação e geram requisitos novos, que virão em um adendo a este Tech Spec.
- Ordem de prioridade (PRD): RF1, RF2, RF7, RF8 e RF11 primeiro.

## Estado atual do código (verificado)
- RF12 **já tem parte feita**: em `LancamentoForm.tsx`, quando `gaveta.habilitado` é falso, o motivo (`gaveta.motivo`, vindo de `pelaGaveta.ts`) já é exibido num `<p role="note">` ligado ao interruptor por `aria-describedby`. Ele fica abaixo do interruptor, em texto `textMuted` pequeno, e por isso passou despercebido na navegação. O trabalho é de visibilidade e proximidade, não de regra. Confirmar no navegador antes de mexer.
- O botão **Salvar já está no `footer` do `Modal`**, fora do corpo rolável. RF11 depende de confirmar que o `Modal` mantém o rodapé visível em 390×844 (ver Riscos).
- `Table` (`src/components/ui/Table`) vira lista de "rótulo / valor" abaixo de `breakpoints.sm` via `data-label`. É a origem das 8 linhas por caixa e das 6 linhas por movimento.
- `Tabs` já tem `overflow-x: auto` e `flex-shrink: 0` por aba, mas sem indício de rolagem; é daí que vem o "Categorias" cortado.
- `RecebidoPorForma` + `totaisPorForma`/`formasDoResumo` (`caixa/agregados.ts`, `caixa/resumo.ts`) já calculam o total por forma de pagamento para o caixa aberto. O extrato pode reaproveitar a lógica.

## Design

### Telas/estados
**Caixas anteriores (`/caixa/historico`)**
- Celular e desktop: lista de cartões (substitui a `Table` nesta tela). Cada cartão: linha 1 = período ("dd/mm hh:mm → dd/mm hh:mm") + `Diferenca`; linha 2 = "Abriu X · Fechou Y"; linha 3 = Entradas · Saídas. Alvo de toque é o cartão inteiro, com seta `›` ao final. Meta: ≥ 3 cartões em 390×844.
- Desktop: o mesmo cartão em uma coluna larga, com as três linhas distribuídas em colunas dentro do cartão (grid), sem voltar à tabela, para os dois tamanhos terem a mesma informação.
- Estados: carregando (esqueletos de 4 cartões, altura do cartão), erro, vazio e sem permissão (já existem; só muda a altura do esqueleto).
- Diferença sempre em texto (`Sobra`/`Falta`/`Sem diferença`) além da cor. Hoje `Diferenca` mostra "—" para `null` e nenhum rótulo para zero além do selo; ajustar para "Sem diferença" quando o valor é 0 e "Sem conferência" quando `null` (caixa fechado antes da conferência por grupo).

**Extrato (`/caixa/historico/[caixaId]`)**
- Resumo único (mesmo componente em qualquer largura): período, quem abriu/fechou, fundo, entradas, saídas, diferença do fechamento e o quadro "Por forma de pagamento" (valor e quantidade por forma, sem a barra empilhada decorativa para ocupar menos altura; a barra pode voltar no desktop se couber).
- Barra única de ferramentas: filtros de tipo e de turno à esquerda; CSV e PDF à direita, com hierarquia clara (filtros como chips/select, exportar como `Button` secundário agrupado sob o rótulo "Exportar"). No celular: filtros em uma linha com rolagem horizontal discreta; exportar vira um único botão "Exportar" que abre as duas opções (menu/`BottomSheet`).
- Movimentos no celular: linha compacta de 2 linhas — (selo do tipo · forma) + valor com sinal; data/hora abaixo. Tocar expande (disclosure) e mostra Usuário e Motivo. Estado expandido por item, `aria-expanded`.
- Movimentos no desktop: tabela sem a repetição de "Turno de …" (ver Decisões). Colunas: Data/hora, Tipo, Forma, Usuário, Motivo, Valor.
- Estados: carregando, erro, vazio, "sem resultado para os filtros" (já existem).

**Financeiro**
- Abas: três abas cabem em 390 px (rótulos "Fluxo de caixa", "Lançamentos", "Categorias" em `fontSizes.sm`, `padding` reduzido). Se o rótulo maior não couber, usar `variant="segmentada"` no celular (já existe e é `nowrap`, `flex: 1`) e manter `linha` no desktop. Se mesmo assim estourar, `TabList` ganha degradê na borda direita (indício de rolagem).
- Fluxo de caixa (celular): ordem = cabeçalho com período atual e botão "Alterar período" (recolhido) → `SaldoPeriodo` → restante. Os controles (atalhos, "Personalizar período" e "Ver por") ficam num bloco recolhido que mostra só "Este mês · 01/11 a 30/11". No desktop os controles continuam visíveis lado a lado, como hoje.
- Ações de criação: o botão do topo é a ação principal. O estado vazio de Lançamentos não repete "Novo lançamento" (mostra só o texto, ou aponta para o botão do topo). "Lançar despesa" nas Saídas vazias é removido; o texto "Nenhuma saída no período." basta. Exceção mantida: "Criar categoria" (ação diferente).
- Categorias (celular): `OptionGroup` de tipo ocupa a largura (3 colunas, rótulos sem quebra, `minmax(0, 1fr)`); cada categoria numa linha: nome (trunca com reticências se preciso) · selo de situação · ícone de editar.
- Novo lançamento: ordem = Tipo → Categoria → **Valor (destaque, maior, `inputMode="decimal"`)** → Data → Forma de pagamento → Descrição → "Mais detalhes" (recolhido: Pago a/Recebido de, Documento, Observação) → "Saiu da gaveta" com motivo. Salvar permanece no rodapé do modal.
- "Saiu da gaveta" desabilitado: o motivo vira texto visível logo abaixo do interruptor, em `colors.text` (não `textMuted`), com ícone de informação, ligado por `aria-describedby`. Já existe; só muda a apresentação.

### Componentes do design system reaproveitados
`Text`, `Button`, `Link`, `StatusBadge`, `Skeleton`, `Pagination`, `Select`, `Input`, `Tabs` (variante `segmentada`), `OptionGroup`, `Accordion`/`AccordionItem` (para "Mais detalhes" e para os controles de período), `Switch`, `InfoCard`, `BottomSheet` (menu Exportar no celular), `Table` (desktop do extrato).

### Componentes novos (e onde ficam)
- `src/components/ui/ListaItem` (ou `CartaoLinha`): linha/cartão tocável de 2–3 linhas, usado por Caixas anteriores e pelos movimentos no celular. Vai ao design system porque já aparece em duas telas.
- `src/components/caixa/CaixaFechadoCard/` — cartão do histórico (usa `ListaItem`, `Diferenca`, `Link`).
- `src/components/caixa/ResumoExtrato/` — resumo único do extrato, incluindo `FormasDoExtrato`.
- `src/components/caixa/MovimentoItem/` — linha compacta expansível (celular).
- `src/components/caixa/BarraExtrato/` — barra de filtros + exportação (extraída de `MovimentosLista`, que hoje as mistura com a lista).

### Tokens de tema
Somente os existentes (`space`, `colors.surface/border/text/textMuted/accent/primarySoft`, `radii`, `fontSizes`, `breakpoints`). Criar apenas, se necessário: `shadows`/`colors` não; um token `touchTarget` (44 px) só se ainda não houver (a `Tab` e a `Opcao` já usam `44px` literal — não ampliar o problema; mover para o tema se for tocar nesses arquivos).

### Responsividade
Breakpoints `sm` (≤ celular) e `md` (desktop). Auditar 390 px e 1366 px nos dois temas. Nenhum rótulo cortado em 390 px.

## Arquitetura da solução

### Arquivos afetados
**Caixa**
- `src/components/caixa/HistoricoCaixasPage/HistoricoCaixasPage.tsx` e `.styles.ts`: troca `Table` por lista de `CaixaFechadoCard`; remove a coluna condicional `comDiferenca` (a diferença sempre aparece, com "Sem conferência" quando ausente).
- `src/components/caixa/Diferenca.tsx` + `format.ts` (`describeDiferenca`): rótulo para zero e para `null`.
- `src/components/caixa/ExtratoCaixaPage/ExtratoCaixaPage.tsx`: usa `ResumoExtrato` no lugar do `Panel`/`InfoList`; passa os dados de diferença e fundo.
- `src/components/caixa/MovimentosLista.tsx` e `.styles.ts`: separa a barra (`BarraExtrato`); renderiza `MovimentoItem` no celular (`useIsMobile`) e `Table` no desktop; remove `Sub` com "Turno de …"; agrupamento por turno.
- `src/components/caixa/agregados.ts` / `resumo.ts`: reaproveitar `totaisPorForma` e `formasDoResumo` no extrato (sem alteração de regra). Se necessário, extrair a lista de formas de `RecebidoPorForma` para um componente sem cartão (`ListaFormas`) usado pelos dois.
- `src/components/caixa/movimentos.ts`: nova função pura `agruparPorTurno(movimentos, turnos)` (testável).

**Financeiro**
- `src/components/ui/Tabs/Tabs.styles.ts` / `Tabs.tsx`: degradê de rolagem + ajuste de padding; `FinanceiroPage.tsx` escolhe `variant` por largura.
- `src/components/financeiro/FluxoCaixa/FluxoCaixa.tsx` e `.styles.ts`: reordena (`SaldoPeriodo` antes dos controles no celular), controles dentro de `Accordion` com resumo do período atual.
- `src/components/financeiro/ComposicaoFluxo/ComposicaoFluxo.tsx`: remove o botão "Lançar despesa" e a prop `onLancarDespesa` (e a passagem em `FluxoCaixa`/`FinanceiroPage`).
- `src/components/financeiro/LancamentosLista/LancamentosLista.tsx`: remove o botão "Novo lançamento" do estado vazio sem filtro (mantém "Criar categoria" e "Limpar filtros").
- `src/components/financeiro/CategoriasLista/CategoriasLista.tsx` + `Financeiro.styles.ts`: filtro de tipo sem estouro; linha compacta (célula única com nome + selo + ação) no celular, sem os `data-label` de 3 linhas.
- `src/components/financeiro/LancamentoModal/LancamentoForm.tsx` e `LancamentoModal.styles.ts`: nova ordem de campos, `Valor` em destaque, `Accordion` "Mais detalhes", apresentação do motivo do interruptor.

### Tipos/dados
Nenhuma mudança em `src/types` nem em chamadas à API. Todos os dados já existem: `CaixaFechado` (`abriu`, `fechou`, `totalDiferenca`, `valorFundoCaixa`, entradas/saídas), `Movimento` (`turnoId`, `usuario`, `motivo`, `formaPagamento`) e `TurnoRef`. Novo tipo local em `movimentos.ts`: `GrupoTurno = { turnoId: number | null; rotulo: string; itens: Movimento[] }`.

### Server vs Client
Tudo continua Client Component (já são: dependem de `useRouter`, TanStack Query, estado local). Os componentes novos não têm dado próprio: recebem por props e são Client por usarem `styled-components` (padrão do projeto) e `useIsMobile`.

## Decisões técnicas e trade-offs
- **Cartões em vez de `Table` no histórico (também no desktop).** Mantém uma só marcação para as duas larguras e cumpre "mesma informação". Perde a leitura em colunas para comparar valores; aceitável porque a diferença (o que se audita) passa a ser o destaque. Alternativa descartada: manter `Table` no desktop e cartão no celular — duplica marcação e já foi a causa da divergência do resumo.
- **Agrupar por turno, não coluna própria (RF4).** Um cabeçalho por grupo ("Turno de Fulano") elimina a repetição de vez; uma coluna de turno ainda repetiria o nome. Quando o caixa teve um único turno, mostra-se uma linha de contexto acima da tabela, sem cabeçalhos de grupo. Com paginação (20 itens), um grupo pode ser cortado entre páginas: o cabeçalho é repetido na página seguinte ("Turno de Fulano (cont.)"). Alternativa: coluna "Turno" curta; mais simples, menos limpa.
- **Disclosure por item no celular (RF3), não modal.** Mantém contexto e mantém a lista rolável; custo: estado de expansão por item. Estado local em `MovimentoItem`.
- **`useIsMobile` para escolher marcação** (já usado em `FluxoCaixa`), em vez de duplicar com CSS `display: none`, para não renderizar duas árvores e evitar leitor de tela lendo ambas.
- **Reuso de `Accordion` para "Mais detalhes" e para os controles de período**, em vez de novo componente; `FiltroPeriodo` já usa `recolherCampos` com `Accordion`, então a mesma linguagem se mantém.
- **Remover (não esconder) as chamadas duplicadas (RF9).** Menos props e menos caminhos de código. O custo é o estado vazio de Saídas ficar só com texto.
- **Sem regra de negócio alterada.** Cálculo de esperado, retiradas, fluxo e categorias permanecem intactos; os cálculos novos (totais por forma no extrato) reaproveitam funções já testadas.

## Riscos / pontos de atenção
- **Rodapé do `Modal` em 390×844 com teclado aberto.** O Salvar já está no `footer`, mas o teclado virtual (e o `TECLADO_DECIMAL` próprio do projeto, `src/components/teclado`) pode cobri-lo. Validar em dispositivo real/emulado; se cobrir, o rodapé precisa ser `position: sticky` acima do teclado.
- **Teclado customizado e foco.** Reordenar campos e mover alguns para um `Accordion` recolhido afeta a ordem de foco e o `TECLADO_ALFA` de Observação; testar tab order e a abertura do teclado ao expandir "Mais detalhes". Campos recolhidos com erro de validação precisam abrir o bloco automaticamente (usar `hasError` do `AccordionItem`).
- **`describeDiferenca`/`Diferenca` são usados também em `ResumoFechamento` e no fechamento por grupo.** Alterar o rótulo para zero/`null` não pode mudar o comprovante em PDF (`comprovanteTurnoPdf.ts`) nem os testes existentes (`ResumoFechamento.test.tsx`, `conferenciaAgrupada.test.ts`). Preferir criar uma variante (`Diferenca` com prop `rotuloSemDiferenca`) a mudar o padrão.
- **`useCaixaDoHistorico` só acha o caixa se a pessoa veio pelo histórico.** Num acesso direto ao extrato, os campos de resumo (período, responsáveis, fundo, diferença) ficam ausentes. Com RF2 isso fica mais visível; tratar como estado "dados do caixa indisponíveis" no `ResumoExtrato` ou buscar o caixa (decidir com o back se há endpoint de detalhe; senão manter e documentar).
- **Total por forma no extrato vem de `totaisPorForma(movimentos)`,** que conta sangria como dinheiro e não inclui fundo. Garantir que o rótulo diga "Entradas por forma" para não ser lido como saldo.
- **Testes existentes quebram de propósito:** `HistoricoCaixasPage.test.tsx`, `MovimentosLista.test.tsx`, `ExtratoCaixaPage.test.tsx`, `FluxoCaixa.test.tsx`, `LancamentosLista.test.tsx`, `CategoriasLista.test.tsx`, `LancamentoModal.test.tsx`, `Tabs.test.tsx`. Atualizar junto com cada mudança, não no fim.
- **Contraste/tema.** Qualquer cor nova de cartão/degradê precisa de verificação nos temas claro e escuro (AA).
- **Layout em larguras abaixo de 390 px** (ex.: 360) não está nos critérios, mas as mesmas regras (`minmax(0, 1fr)`, `nowrap` + truncar) devem evitar regressão.

## Fora de escopo técnico
- RF6 (caixa aberto) e RF13 (lista de lançamentos com dados): exigem passada própria em homologação; entram em adendo.
- Qualquer mudança de API, de regra de negócio ou de tipos de dados.
- Novas exportações; mudanças no conteúdo do PDF/CSV do extrato (apenas a posição dos botões muda).
- Formulário de assumir turno e fechar caixa (`conferencia-turno-agil`).
- Outros módulos e menu lateral.
- Refatorar `Table` do design system: o comportamento "vira lista no celular" continua valendo para as demais telas.
