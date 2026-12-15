# PRD: Gestão de Preços refeita conforme o protótipo

Referência visual e de comportamento: protótipo interativo `murel-precos-mockup.html` (celular, tema escuro azul-marinho e amarelo). Onde este PRD e o protótipo divergirem, vale o protótipo, salvo nos pontos listados em "Pontos em aberto".

## Escopo por fases (decidido em 2026-12-15, após conferir o Swagger)
- **Fase 1 (esta entrega, sem depender do back-end)**: RF1 a RF12, RF15 a RF17, RF21 a RF26, mais **Duplicar** e **Encerrar vigência** (RF9 e RF10) e a aba **Info** (RF18) sem histórico e sem "Vincular empresa". Para Convênio, a aba Tarifa (RF13) mostra o que a API já tem: percentual do conveniado por faixa e empresa vinculada. Para Evento, a aba Tarifa (RF14) mostra as faixas e a janela de datas das regras. Convênio e Evento no cadastro (RF20) seguem os campos que a API já aceita.
- **Fase 2 (depende do back-end)**: histórico de alterações (RF19), valor fixo e lotação do Evento, horas grátis, limite por placa, validação por QR e "quem paga" do Convênio, e o "+ Vincular empresa" na aba Info. Ficam fora da Fase 1, sem texto fictício na tela.

## Problema
A Gestão de Preços atual (lista com busca, detalhe em abas, simulador, cadastro em 3 etapas) responde bem a "quanto esta tabela cobra", mas deixa de fora o que o gestor precisa para **governar** os preços no dia a dia:
- Não há aviso quando duas tabelas vigentes valem no mesmo dia da semana; o conflito só aparece na hora da cobrança.
- A lista não separa por tipo de regra (Padrão, Convênio, Evento) nem mostra, de relance, dias de aplicação, categorias e valor de cada tabela.
- Convênios e eventos têm regras próprias (horas grátis, desconto, valor fixo por entrada, lotação, validação do ticket), mas hoje são apresentados como uma tabela comum.
- Não existe histórico de quem alterou o quê e quando, nem atalhos para duplicar uma regra ou encerrar sua vigência.
- O protótipo aprovado propõe uma composição única para tudo isso, e a tela atual não segue essa composição.

## Objetivo
A tela de Gestão de Preços fica igual ao protótipo: lista por tipo e situação com resumo e alerta de conflito, detalhe em 4 abas (Tarifa, Semana, Simular, Info) com comportamento próprio para Padrão, Convênio e Evento, e as ações Editar, Duplicar e Encerrar vigência, com histórico de alterações. O gestor entende o que cada regra cobra, quando vale e se há conflito, sem abrir o cadastro.

## Usuário-alvo
Administradores e gestores que definem e conferem os preços praticados, principalmente no celular (consulta rápida, ajuste pontual, conferência durante a operação), também no computador.

## Requisitos funcionais

### Lista
- RF1: Cabeçalho com título "Gestão de Preços" e botão **+ Nova regra** sempre visível no topo.
- RF2: Filtro por **tipo de regra** em chips (Padrão, Convênio, Evento), cada um com a cor do tipo e a contagem de regras na situação escolhida. Só aparecem tipos que têm ao menos uma regra naquela situação; se o tipo selecionado deixar de ter regras, a seleção passa ao primeiro tipo disponível.
- RF3: Filtro por **situação** em texto (Vigentes, Agendadas, Encerradas), com a opção ativa destacada. Todas as opções ficam visíveis, sem corte pela borda da tela.
- RF4: Cada regra da lista é um cartão com: nome, selo do tipo, faixa de cor do tipo na borda esquerda, os 7 dias da semana (D S T Q Q S S) com os dias de aplicação marcados, resumo de preço, selo de situação (Vigente, Agendada, Encerrada), indicação de que abre o detalhe e as categorias atendidas ("Todas Categorias" quando atende todas).
- RF5: Resumo de preço por tipo: Padrão mostra valor por hora e diária; Convênio mostra horas grátis e o desconto depois delas; Evento mostra o valor fixo por entrada.
- RF6: **Alerta de conflito**: quando duas regras Padrão vigentes se aplicam ao mesmo dia da semana, a lista mostra um aviso em destaque (laranja) explicando o conflito, e os dias em conflito aparecem em laranja nos cartões envolvidos. O alerta é calculado a partir das regras já carregadas e traz um atalho para ver os dias conflitantes. Não bloqueia nenhuma ação.
- RF7: Lista vazia para a combinação tipo + situação mostra mensagem "Nenhuma regra do tipo X com essa situação".
- RF8: Tocar em um cartão abre o detalhe; o botão "‹ Tabelas de preço" volta à lista preservando tipo e situação escolhidos.

### Detalhe
- RF9: Cabeçalho do detalhe com nome da regra, selo do tipo e situação, botão **Editar** e menu **⋯** com **Duplicar** e **Encerrar vigência**.
- RF10: **Duplicar** cria uma nova regra com os mesmos dados e nome "<nome> (cópia)", e confirma ao usuário. **Encerrar vigência** programa o fim da vigência da regra e confirma ao usuário. As duas ações pedem confirmação antes de executar.
- RF11: Quatro abas: **Tarifa**, **Semana**, **Simular**, **Info**. A aba Tarifa é a aberta por padrão.
- RF12: Aba **Tarifa** (Padrão): tolerância de entrada e de troca de faixa; seletor de categoria (ou "Todas Categorias" quando a regra atende todas); lista de faixas ("Até N h" e valor) e a regra de excedente acima da última faixa (valor por hora extra).
- RF13: Aba **Tarifa** (Convênio): colunas Permanência, Padrão (valor cheio riscado) e Convênio (valor com benefício); e o quadro de benefício com: benefício (horas grátis e desconto), como valida, quem paga, limite e o que acontece sem validação.
- RF14: Aba **Tarifa** (Evento): valor fixo por entrada para a categoria escolhida, janela do evento (início e fim), e o quadro com como cobra, o que acontece depois do evento e a lotação (vagas e aviso ao atingir percentual).
- RF15: Categorias sem atendimento pela regra não são selecionáveis no seletor de categoria (ficam esmaecidas) ou não aparecem.
- RF16: Aba **Semana**: eixo de 0h a 24h e uma barra por dia da semana. Dia em que a regra vale mostra a faixa de horário na cor do tipo; dia em que não vale mostra "Não se aplica". Para Evento, a barra mostra só a janela do evento.
- RF17: Aba **Simular**: controle deslizante de permanência (5 min a 24 h, passo de 5 min) com o tempo escrito por extenso, e valor estimado. Para Padrão, explica a faixa aplicada; para Convênio e Evento, compara com a tabela padrão e mostra economia ou acréscimo. Mantém o aviso "Estimativa. O valor real é calculado no momento da saída."
- RF18: Aba **Info**: tipo de regra, empresas conveniadas (só Convênio, com acesso a **+ Vincular empresa**), vigência, dias e horários, categorias permitidas e **Histórico de alterações**.
- RF19: **Histórico de alterações**: lista, do mais recente ao mais antigo, com quem alterou, o que mudou (ex.: "alterou 'Até 2 h' de R$ 20,00 para R$ 25,00" ou "criou a regra") e data e hora.

### Cadastro e edição
- RF20: Cadastro e edição ganham os tipos **Convênio** e **Evento** com os campos próprios descritos em RF13 e RF14 (horas grátis, desconto, regras de validação, limite, valor fixo, janela, lotação, comportamento depois do evento), além do que já existe para Padrão.
- RF21: Continuam valendo o cadastro em 3 etapas, a grade semanal de horários, as faixas, os avisos não bloqueantes, o destaque "antes → depois", o bloqueio de salvar sem alterações e a confirmação ao sair com alterações.

### Transversais
- RF22: Menu inferior do aplicativo (Pátio, Caixa, Entrada, Saída, Mais) permanece visível e nunca cobre conteúdo ou ação da tela.
- RF23: Estados de carregamento, erro com **Tentar novamente**, lista vazia, regra que deixou de existir e sem permissão continuam existindo.
- RF24: Tela funciona a partir de 360 px de largura, sem rolagem horizontal, com alvos de toque confortáveis; em telas maiores a composição aproveita o espaço sem esconder funções.
- RF25: A regra aberta, o tipo e a situação escolhidos continuam refletidos no endereço (recarregar ou compartilhar leva ao mesmo ponto); o botão Voltar do navegador devolve da regra à lista.
- RF26: Respeita o tema claro e escuro do aplicativo e a redução de movimento do sistema.

## Fora de escopo
- Mudar o cálculo oficial de cobrança: a simulação continua sendo estimativa.
- Mudar permissões de acesso ao módulo.
- Excluir regras.
- Edição de histórico (só leitura).
- Aplicar na prática a cobrança de Evento e Convênio na saída do veículo, se o back-end ainda não a suportar: esta entrega cobre cadastro, consulta e exibição (ver pontos em aberto).

## Critérios de aceite
- [ ] A lista mostra chips de tipo com contagem, filtro de situação com as 3 opções visíveis e cartões com nome, tipo, dias, resumo de preço, situação e categorias, como no protótipo.
- [ ] Com duas regras Padrão vigentes no mesmo dia, aparece o alerta de conflito e os dias envolvidos ficam em laranja nos dois cartões; sem conflito, não aparece.
- [ ] Abrir uma regra mostra o detalhe com 4 abas e Tarifa aberta; voltar mantém tipo e situação escolhidos.
- [ ] Tarifa de uma regra Convênio mostra as 3 colunas e o quadro de benefício; a de Evento mostra valor fixo, janela e quadro de lotação.
- [ ] Aba Semana mostra barras por dia, "Não se aplica" nos dias fora da regra e só a janela do evento no tipo Evento.
- [ ] Aba Simular atualiza o valor ao mover o controle e compara com a tabela padrão em Convênio e Evento.
- [ ] Aba Info exibe o histórico com autor, mudança e data/hora.
- [ ] Duplicar e Encerrar vigência pedem confirmação, executam e confirmam; a lista reflete o resultado.
- [ ] É possível cadastrar e editar regras dos tipos Padrão, Convênio e Evento.
- [ ] A 360 px não há rolagem horizontal e o menu inferior não cobre conteúdo.
- [ ] Funcionalidades atuais não citadas aqui (grade 7×24, avisos de faixas, "antes → depois", confirmação ao sair) seguem funcionando.
- [ ] Acessibilidade WCAG 2.2 AA: contraste, alvos de toque, foco por teclado e leitura por leitor de tela.

## Métricas de sucesso
- Menos conflitos de preço vigentes simultâneos nas empresas.
- Menos toques para conferir o valor de uma regra no celular.
- Mais ajustes e cadastros de preço concluídos pelo celular.
- Uso de Duplicar em vez de recriar regras do zero.

## Pontos em aberto
- **Dependências de back-end (conferido no Swagger em 2026-12-15)**: os preços vêm do recurso `Rotatividade` (listar paginado, criar, atualizar com `PUT` que substitui tudo, e `simular`). Não há excluir, duplicar, encerrar nem histórico.
  - **Já existe**: tipo de regra (Padrão do sistema, Padrão, Convênio, Promocional e Evento), vigência com fim opcional, regras por dia da semana com hora e data de início e fim, faixas de valor, diária com adicional, tolerâncias, categorias, empresa conveniada (uma por tabela) e percentual do conveniado por faixa. A simulação oficial (`simular`) existe, mas não considera convênio.
  - **Dá para fazer só no front**: **Duplicar** (criar com os dados da regra e nome "(cópia)") e **Encerrar vigência** (atualizar com o fim da vigência preenchido). Ambos funcionam sobre o que a API já oferece, mas o `PUT` e o `POST` precisam de todos os campos.
  - **Não existe na API**: histórico de alterações da regra (só há auditoria do painel administrativo da Murel, que não serve ao cliente), valor fixo e lotação do Evento, horas grátis e limite por placa do Convênio, regras de validação por QR e "quem paga". Hoje o Convênio é só um percentual por faixa e o Evento não tem campos próprios. Esses itens (RF13, RF14, RF18/RF19 e RF20) exigem trabalho no back-end ou ficam como texto fixo/escondidos em uma primeira fase.
  - **Cuidado**: a API recusa criar tabela que empate com outra (mesmo tipo, vigência, categoria e regras sobrepostas). Por isso, conflito entre duas regras Padrão só ocorrerá com categorias diferentes ou horários que não empatam; confirmar se o alerta de RF6 ainda faz sentido ou se deve considerar também sobreposição parcial.
- **Cobrança real de Evento e Convênio**: confirmar se a saída do veículo já aplica essas regras ou se é entrega separada.
- **Mockup é dado fictício**: valores por categoria no protótipo são multiplicadores de exemplo sobre a categoria Carro Médio; confirmar se o real é por categoria cadastrada ou esse cálculo.
- **Conflito**: o protótipo detecta conflito só entre as duas primeiras regras Padrão; a regra geral (qualquer par de regras Padrão vigentes que compartilham dia) é a adotada aqui. Confirmar se Convênio e Evento entram na detecção (no protótipo, Evento tem prioridade sobre as outras).
- **Prioridade entre tipos**: o protótipo sugere Evento > Convênio > Padrão; confirmar com o negócio.
- **Vincular empresa**: confirmar se o botão apenas leva ao cadastro de empresas conveniadas ou abre um seletor na própria tela.
- **Sobreposição com PRDs anteriores**: este PRD substitui o desenho dos PRDs `precos-lista-detalhe` e `precos-redesign-mobile`; confirmar que nada deles precisa ser preservado além do que está em RF21 e RF23.
