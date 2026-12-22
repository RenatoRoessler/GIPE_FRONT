# Design Spec: Notas Fiscais — novo layout

Insumo de UI/UX para o Tech Spec, a partir de `prd.md` e do protótipo `Notas fiscais Murel.html` (direção visual já aprovada: cards, abas com contagem, chips de filtro, diálogos). Segue `claude-design` (tokens em `src/styles/theme.ts`, componentes em `src/components/ui`) e `PRODUCT.md`. O protótipo é a referência de **estrutura e comportamento**; as cores, o raio e a tipografia vêm do tema (nada de hex do protótipo), nos temas claro e escuro. A barra de navegação e o cabeçalho do protótipo são do protótipo: o app já tem os seus.

## Direção

Modo **Operate**: dado financeiro e pessoal, uso no balcão, no celular. Hierarquia firme: o valor e o que identifica o pedido (placa, serviço) primeiro, o cliente depois, a ação principal sempre à vista. Estado dito em texto (nunca só por cor). Sem ornamento além do que o protótipo traz.

## Estrutura da tela

1. **Título** "Notas Fiscais" (`Text heading`).
2. **Abas** `Tabs` (variante linha) *Pendentes* e *Lançadas*, cada uma com a contagem em pílula (`StatusBadge` neutro) dentro do rótulo; a aba fica na URL (`?aba=`), como hoje.
3. **Resumo** (`role="status"`): o total em destaque (`fontSizes.xl`, `extrabold`, algarismos tabulares) e, ao lado, "N notas pendentes, mais antigas primeiro" / "N notas lançadas no período" em `textMuted`.
4. **Busca**: `Input type="search"` com o rótulo "Buscar nota" e o placeholder "Buscar placa, cliente, documento ou nº". A busca zera ao trocar de aba.
5. **Chips de filtro** (linha com quebra): botões em pílula, `aria-pressed`, o ativo invertido (`text` sobre `background`).
   - Pendentes: Todas · Sem CPF/CNPJ · Há 2 dias ou mais.
   - Lançadas: Este mês · Mês passado · Escolher período. Este último abre os campos *De* e *Até* (`FiltroPeriodo` do design system, que já tem o botão de aplicar e a validação).
6. **Lista de cards**: grade que preenche a largura (`repeat(auto-fill, minmax(min(100%, 340px), 1fr))`), uma coluna no celular, 2 a 3 no desktop dentro de `layout.contentMaxWidth`.

## Card do pedido

Container `surface`, `radii.xl`, borda `border`, `space[3]` de respiro, colunas em flex vertical com a ação no fim (`margin-top: auto`, para os botões alinharem na grade).

- **Linha 1:** título `PLACA · Serviço` (`Text` semibold; a placa em `formatPlacaExibicao`; sem placa, só o serviço) e o **valor** à direita (`lg`, bold, `nowrap`, tabular).
- **Linha 2:** nome (ou e-mail, sem nome) e, em `textMuted`, "CPF 000.000.000-00" / "CNPJ …" / "Nome não informado" (só quando não há nem nome nem documento).
- **Linha 3 (muted):** pendente: "Pago com Pix · solicitada em 18/12, 10:12"; lançada: "Nota nº **1042** · emitida em 18/12/2026".
- **Etiquetas** (`StatusBadge`, sempre com texto):
  - tempo do pedido: neutro ("hoje", "ontem", "há 3 dias"); `caution` quando tem 2 dias ou mais;
  - **Sem CPF/CNPJ**: `caution`;
  - **Possível duplicada**: `caution`;
  - **Lançada**: `success` (só na aba Lançadas).
- **Ações:** pendente: **Lançar nota** (`Button` primário, ocupa o espaço) e **Detalhes** (secundário). Lançada: **Detalhes** e **Editar**. Alvo mínimo `layout.touchTarget`.

## Diálogos

Todos usam o `Modal` do design system (`size="sm"`; tela cheia no celular quando tem formulário; `BottomSheet` não é usado porque o `Modal` já cobre os dois tamanhos). Foco vai para o primeiro campo ou para o título, e volta ao botão que abriu.

### Lançar nota / Editar lançamento
- Título "Lançar nota" / "Editar lançamento".
- **Resumo do pedido** (bloco `surface`): `PLACA · Serviço · R$ valor`, nome e e-mail, "Pago com … em …".
- Só em "Lançar": botão secundário **Copiar dados para emitir** e a dica "Emita a nota no portal e depois informe os dados dela aqui." Ao copiar, o botão vira "Dados copiados" (ou "Não foi possível copiar").
- **Campos** (duas colunas a partir de `sm`, uma no celular): Nome ou razão social (opcional) · CPF ou CNPJ (opcional, máscara automática, valida ao sair do campo) · Número da nota (obrigatório, numérico) · Data de emissão (obrigatória, `max` hoje) · Código de verificação (opcional) · Chave de acesso (opcional, 50 caracteres, tabular/mono) · **PDF da nota** (opcional, `.pdf`, até 5 MB; mostra o nome do arquivo e "Remover").
- **Rodapé:** **Cancelar** (texto) e **Confirmar lançamento** / **Salvar alterações** (primário; "Enviando…" e tudo desabilitado durante o envio).
- Erros abaixo do campo, em `danger`, com `aria-invalid` e `aria-describedby`; o foco vai para o primeiro campo com erro. Falha do servidor: `ErrorBanner` no topo do formulário, dados preservados.

### Detalhes
- Título "Pedido de nota" ou "Nota nº 1042".
- Resumo do pedido; bloco com CPF/CNPJ e, se lançada, emissão, código de verificação, chave (quando houver) e, com `possuiPdf`, a indicação "PDF anexado" (o back não tem rota para baixar o PDF de lançamento manual; o download fica fora de escopo).
- Alerta `InlineNotice` (aviso) para possível duplicada: "Há outro pedido com o mesmo cliente, placa e valor, feito com poucos minutos de diferença. Confira antes de lançar os dois."
- **Histórico**: lista ordenada, do mais recente ao mais antigo, com a linha lateral do protótipo (`border`), a descrição, e abaixo, em `textMuted`, "responsável · 18/12, 10:12"; o motivo, quando houver. Carrega ao abrir (esqueleto "Carregando histórico"; erro com "Tentar novamente").
- **Rodapé:** Fechar (texto), **Descartar pedido** (secundário, pendentes) ou **Desfazer lançamento** (secundário, lançadas manuais), e o primário **Lançar nota** / **Editar**.

### Desfazer lançamento
- Título "Desfazer o lançamento?", resumo do pedido e o texto: "A nota nº X volta para Pendentes e o histórico é mantido. Isso não cancela a nota no portal da prefeitura."
- Campo **Motivo** (obrigatório, `Textarea` curto); erro "Informe o motivo."
- Rodapé: **Voltar** e **Desfazer lançamento** (primário).

### Descartar
Sem diálogo: ação direta pelo detalhe, com o aviso e **Desfazer** (padrão do protótipo; a ação é reversível).

## Avisos (toast)

`Toast` do design system, na posição que ele já tem (pílula no topo, como nos demais fluxos), com ação **Desfazer** por 7 s: "Nota nº 1042 lançada", "Alterações salvas", "Pedido descartado", "Nota voltou para Pendentes", "Ação desfeita". O `Toast` atual não tem ação e dura 2 s: ver Componentes novos.

## Estados

- **Carregando:** cards esqueleto (`Skeleton`), `role="status"` "Carregando notas".
- **Vazio:** Pendentes "Tudo em dia" + "Não há notas aguardando lançamento."; Lançadas "Nenhuma nota lançada neste período" + "Escolha outro período."
- **Nada encontrado** (busca ou filtro ativo): "Nada encontrado" + "Confira a busca ou limpe os filtros." com o botão **Limpar filtros**.
- **Erro:** `ListError` com "Tentar novamente"; 403: "Você não tem permissão para acessar esta página." sem nenhuma nota.
- **Atualizando** (refetch): lista a 60% de opacidade, como hoje.

## Componentes

### Reaproveitados
`Tabs`, `Input`, `Textarea`, `Button`, `Modal`, `StatusBadge`, `InlineNotice`, `ErrorBanner`, `Skeleton`, `FiltroPeriodo`, `Text`, `Toast`, `ListError` e `EmptyState` (de Mensalistas).

### Novos
- **`ui/Chips` (ou `FilterChips`)**: grupo de botões em pílula com `aria-pressed` (single-select), reutilizável. Verificar antes se `QuickAmountChips` já serve; se não, criar no design system.
- **`ui/Toast` com ação**: estender o `Toast` com `actionLabel`/`onAction` e `duration` maior, sem quebrar os usos atuais.
- **`notas/NotaCard`**: card do pedido (substitui a tabela de `NotasList`).
- **`notas/LancamentoModal`**, **`notas/DetalheNotaModal`**, **`notas/DesfazerLancamentoModal`**.
- **`ui/ArquivoCampo`** (campo de PDF com nome do arquivo e remover) se nenhum campo de arquivo existir no design system.

## Tokens

Nenhum novo valor visual: `colors.surface`, `surfaceMuted`, `background`, `text`, `textMuted`, `border`, `borderStrong`, `primary`, `onPrimary`, `caution`/`cautionSoft`, `success`/`successSoft`, `danger`, `focus`; `space`, `radii.xl` (cards) e `radii.full` (chips), `fontSizes` (`xl` total, `lg` valor, `md` corpo, `sm`/`xs` apoio), `fontWeights`, `layout.touchTarget`, `layout.contentMaxWidth`, `layout.bottomNavReserved`, `breakpoints.sm/md`.

## Responsividade

- **< sm (480px):** uma coluna; chips quebram em linhas; formulários em uma coluna e `Modal` em tela cheia; botões do rodapé empilhados com o primário em cima; toast mantém o comportamento atual.
- **md em diante:** grade de 2 colunas; **lg**: 3 colunas dentro de `contentMaxWidth`; campos do formulário em 2 colunas.
- Nada rola na horizontal; textos longos (e-mail, razão social) quebram (`overflow-wrap: anywhere`).

## Acessibilidade

- Abas com `role="tablist"`; contagem incluída no nome acessível ("Pendentes, 3").
- Resumo e toast em `role="status"` (anunciam a mudança).
- Chips com `aria-pressed`; cartões não são links inteiros: só os botões são interativos.
- Diálogo com `aria-labelledby`, foco preso e devolvido; Esc fecha (exceto durante o envio).
- Erros ligados ao campo (`aria-describedby`), cor nunca é o único sinal (etiquetas têm texto).
- Contraste conforme os tokens do tema nos dois temas; `prefers-reduced-motion` respeitado (sem animação além da transição de opacidade).
