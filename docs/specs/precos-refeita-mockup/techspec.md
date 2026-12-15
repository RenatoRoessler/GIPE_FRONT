# Tech Spec: Gestão de Preços refeita conforme o protótipo (Fase 1)

## Referências
- PRD: ./prd.md (escopo da Fase 1 no topo)
- Protótipo: `murel-precos-mockup.html`
- API conferida no Swagger em 2026-12-15: recurso `Rotatividade` (GET paginado, POST, PUT, `simular`).
- Design: seção "Design" abaixo (via skill `claude-design`; composição guiada pelo protótipo e por `PRODUCT.md`).

## Design
**Telas/estados** (duas visões na mesma rota `/precos`, decididas pelo endereço):
- **Lista** (sem `?preco=`): título + **+ Nova regra**; chips de tipo com contagem; filtro de situação em texto; alerta de conflito; cartões de regra. Estados: carregando (esqueleto), erro com "Tentar novamente", sem permissão, nenhuma tabela cadastrada (com "Nova regra"), nenhuma regra na combinação tipo + situação.
- **Detalhe** (`?preco=<id>`): "‹ Tabelas de preço", nome, selos, **Editar** e menu **⋯** (Duplicar, Encerrar vigência) e abas **Tarifa / Semana / Simular / Info**. Estados: carregando, tabela inexistente.
- Confirmação ao encerrar vigência (diálogo) e aviso de sucesso/erro (Toast).

**Componentes do design system reaproveitados**: `Button`, `BackButton`, `Tabs` (variante segmentada), `StatusBadge`, `Skeleton`, `ErrorBanner`, `Text`, `Toast`, `ConfirmDialog`, `Modal`. Mantidos: `PrecoSemana` (aba Semana), `SimuladorCobranca` (aba Simular), `ErroSemPermissao`.

**Componentes novos** (em `src/components/precos/`, específicos da feature):
- `FiltrosPrecos` (chips de tipo + situação), `PrecoCartao`, `AlertaConflito`, `MenuAcoesPreco` (menu ⋯), `TarifaPreco` (aba Tarifa), `InfoPreco` (aba Info), `DiasDaSemana` (os 7 quadradinhos D S T Q Q S S).

**Tokens**: cores do tema (`background`, `surface`, `border`, `primary`, `accent`, `success`, `caution`, `info`, `danger`, `textMuted`). Novo token `colors.tipoRegra` (`padrao`, `convenio`, `promocional`, `evento`) nos dois temas, para a faixa de cor e o ponto de cada tipo: Padrão = `primary`, Convênio = `info`, Promocional = `success`, Evento = roxo (novo). O tipo sempre aparece também em texto (cor nunca é o único sinal). Fonte monoespaçada (`fontFamilies.mono`) nos valores em reais.

**Responsividade**: celular primeiro (360 px). A partir de `md` a lista vira grade de 2 colunas e o detalhe limita a largura (≈ 720 px), sem esconder função. Menu inferior: nenhuma barra fixa nova; o fim da tela usa a folga já existente (`folgaDaBarra`).

## Arquitetura da solução
**Lógica pura (testada com Vitest)**
- `filtros.ts`: `FiltroSituacao` passa a `vigente | agendada | encerrada | inativa` (padrão `vigente`, sem "Todas"); novos `FiltroTipo`, `tiposDisponiveis(precos, situacao, agora)` (só tipos com regra, com contagem) e `filtrarPrecos(precos, {tipo, situacao}, agora)`. Remove a busca por texto e a contagem textual.
- `conflitos.ts` (novo): `detectarConflitos(precos, agora)` devolve, por tabela, os dias em conflito. Há conflito quando duas tabelas **Padrão vigentes** têm regra ativa no mesmo dia, com horários que se sobrepõem (horário vazio = dia inteiro) e categoria em comum (`Todas` conta como todas).
- `resumoPreco.ts`: `resumoPreco` continua; novo `precoEmDestaque(preco)` devolve as linhas do cartão por tipo (Padrão: "R$ x /h · R$ y diária"; Convênio: "desconto de N%"; Evento: primeira faixa).
- `preco.mapper.ts`: novo `encerrarVigencia(view, agora)` que gera `PrecoFormValues` com `fimVigencia` = agora; `copiarPreco(view)` (nome com " (cópia)").

**Estado e dados**
- `usePrecosUrlState.ts`: passa a guardar `tipo`, `situacao` (padrão `vigente`), `preco` e `salvo`; remove `q`, `pagina`, `lista`. `selecionar(id)` faz `push` (para o Voltar do navegador voltar à lista); `selecionar(null)` volta à lista.
- `usePrecos.ts`: mantém a carga completa; remove busca e paginação em memória.
- `useSelecaoPrecos.ts`: mantém só a regra "depois de criar, abrir a de maior id" e a busca da tabela do endereço (`inexistente`).
- `useAcoesPreco.ts` (novo): mutation de **Encerrar vigência** (`updatePreco`) que invalida `PRECOS_QUERY_KEY` e `["preco", id]`.

**Telas (todas Client Components: dependem de `useSearchParams`, estado e consulta)**
- `PrecosCockpit.tsx`: escolhe Lista ou Detalhe pelo endereço.
- `PrecoDetalhe.tsx`: cabeçalho, menu ⋯ e as 4 abas.
- Removidos: `EsteiraPlacas`, `DockSimulador`, `PrecoListaCompleta`, `PrecoListItem` (e seus testes).
- `PrecoWizard.tsx`: aceita `copiarDe` (id): carrega a tabela, preenche o formulário com `copiarPreco` e salva como nova (`createPreco`, `savedFlag="criado"`). `precos/novo/page.tsx` lê `?copiarDe=`.
- `theme.ts`: token `colors.tipoRegra`.

## Decisões técnicas e trade-offs
- **Duplicar abre o cadastro preenchido, não grava direto**: a API recusa criar tabela que empate com outra (mesmo tipo, vigência, categoria e regras sobrepostas); uma cópia idêntica sempre falharia. O usuário ajusta o que muda e salva.
- **Encerrar vigência só para tabela Vigente**: grava `fimVigencia` = agora com `PUT` (que substitui tudo, por isso reenvia todos os dados da tabela). Em tabela Agendada o fim seria anterior ao início; nas demais não há o que encerrar.
- **Sem busca e sem paginação**: o protótipo não tem; o filtro por tipo e situação já reduz a lista e a carga é completa (até 50 por página). Se uma empresa passar de ~40 regras numa combinação, reavaliar.
- **Valores não variam por categoria**: o protótipo multiplica o valor por categoria (dado fictício). A API tem uma única tabela de faixas por regra, então a aba Tarifa mostra as categorias atendidas como etiquetas, sem seletor.
- **Simular**: reaproveita `SimuladorCobranca` (já trata categoria, permanência, tolerâncias, diária e desconto da conveniada). Não chama `/Rotatividade/simular`: ele escolhe a tabela pela data de entrada, não a tabela aberta.
- **Convênio**: a aba Tarifa mostra "Valor" e "Conveniado paga" por faixa quando há `percentualConveniada`; empresa vinculada em Info (nome via `usePrecoConvenios`).
- **Evento**: mostra faixas e a janela de datas/horas das regras. Sem valor fixo e sem lotação (Fase 2).
- **Tipos Promocional e "padrão do sistema"**: a API também devolve `Promocional` (3) e `DefaultSistema` (0, mapeado hoje para `null`). Entram como chips próprios ("Promocional" e "Outros") só se existirem.

## Riscos / pontos de atenção
- Rotas `?preco=` já existem em links e no retorno do cadastro (`/precos?salvo=…&preco=…`): continuam abrindo o detalhe.
- Mudar o padrão do filtro de situação para `vigente` esconde tabelas agendadas/encerradas até o usuário trocar o filtro; o retorno do cadastro leva ao detalhe, então não afeta.
- O alerta de conflito é heurístico e só vê o que está carregado.
- Reescrita de testes: os de `PrecosCockpit`, `PrecoDetalhe`, `filtros`, `usePrecos`, `usePrecosUrlState` e `useSelecaoPrecos` mudam de contrato.

## Fora de escopo técnico
- Histórico de alterações, valor fixo/lotação de Evento, horas grátis/limite/validação por QR de Convênio e "Vincular empresa" (Fase 2, dependem do back-end).
- Mudanças em `lib/api` além do mapper; nenhuma chamada nova à API.
