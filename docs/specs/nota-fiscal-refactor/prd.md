# PRD: Notas Fiscais — novo layout e lançamento pela tela

## Problema
A tela "Notas Fiscais" é só de consulta (PRD `nota-fiscal`, RF10): a empresa vê os pedidos pendentes e as notas lançadas, mas emite a nota no portal da prefeitura e registra o lançamento fora do sistema. Faltam dados para identificar o pedido (placa, serviço, forma de pagamento), não dá para completar nome e CPF/CNPJ do cliente, e erro de lançamento ou pedido duplicado não tem correção. O back agora oferece lançar, editar, desfazer, descartar e restaurar, além do detalhe com histórico, e um novo layout foi desenhado para isso.

## Objetivo
Quem cuida das notas acompanha os pedidos, completa os dados do cliente, lança a nota emitida no portal, corrige ou desfaz o lançamento e descarta pedidos indevidos, tudo na própria tela, com cards claros, busca e filtros, em celular e computador.

## Usuário-alvo
Administrador, gestor e operador com permissão administrativa (as mesmas regras de acesso da tela atual), que emitem a nota no portal e precisam registrar o lançamento no sistema. Uso frequente no celular, no balcão.

## Requisitos funcionais
- RF1: A tela tem duas abas, **Pendentes** e **Lançadas**, cada uma com a contagem de notas.
- RF2: Acima da lista, um resumo com o **valor total** e a **quantidade** de notas visíveis (considerando busca e filtros). Em Pendentes, informa que as mais antigas vêm primeiro.
- RF3: Uma **busca** única por placa, cliente, e-mail, documento, serviço ou número da nota, sobre a lista da aba.
- RF4: **Filtros rápidos**. Pendentes: Todas, Sem CPF/CNPJ, Há 2 dias ou mais. Lançadas: Este mês (padrão), Mês passado, Escolher período (com data inicial e final).
- RF5: Cada pedido aparece em um **card** com: título (placa e serviço), valor, nome (ou e-mail, se não houver nome), CPF/CNPJ (ou "Nome não informado"), forma de pagamento e data da solicitação (pendentes) ou número e data de emissão da nota (lançadas).
- RF6: O card sinaliza com etiquetas: há quanto tempo foi pedido (destaque para 2 dias ou mais), **Sem CPF/CNPJ**, **Possível duplicada** (mesmo e-mail, placa e valor com poucos minutos de diferença) e **Lançada**.
- RF7: **Lançar nota** (pendentes): formulário com nome ou razão social (opcional), CPF ou CNPJ (opcional, válido, inclusive o CNPJ alfanumérico, com máscara), número da nota (obrigatório), data de emissão (obrigatória, não futura), código de verificação (opcional), chave de acesso (opcional) e PDF da nota (opcional). O formulário mostra o resumo do pedido.
- RF8: **Copiar dados para emitir**: copia tomador, CPF/CNPJ, e-mail, serviço e valor para a área de transferência, para quem vai emitir a nota no portal.
- RF9: **Editar** uma nota lançada: os mesmos campos do lançamento, com os valores atuais.
- RF10: **Desfazer lançamento**: pede o motivo (obrigatório), a nota volta para Pendentes e o histórico é mantido. Avisa que isso não cancela a nota no portal da prefeitura. Não é oferecido para notas emitidas pelo sistema.
- RF11: **Descartar pedido** (pendentes): tira o pedido da lista; logo depois aparece o aviso "Pedido descartado" com **Desfazer**, que o restaura.
- RF12: **Detalhes** de um pedido: resumo, CPF/CNPJ, dados da nota (quando lançada), alerta de possível duplicada e **histórico** (o que aconteceu, quem fez e quando), do mais recente ao mais antigo.
- RF13: Depois de lançar, editar ou descartar, um aviso confirma a ação por alguns segundos; lançar e editar também oferecem **Desfazer** no aviso.
- RF14: Erros do formulário aparecem junto do campo: documento inválido, número não informado, número já lançado em outra nota, data não informada ou futura, motivo ausente. Falhas de rede ou do servidor aparecem com opção de tentar de novo.
- RF15: Estados da tela: carregando, vazio ("Tudo em dia", "Nenhuma nota lançada neste período"), nada encontrado (com "Limpar filtros") e erro com "Tentar novamente".
- RF16: O acesso segue a regra atual: quem não tem permissão vê o aviso "Você não tem permissão para acessar esta página", sem nenhuma nota.
- RF17: A tela funciona no celular e no computador, nos temas claro e escuro, por teclado e com leitor de tela (abas, diálogos, avisos de status e erros anunciados).

## Fora de escopo
- Emitir a nota pelo sistema (emissão automática ou assistida, `/emissoes`), cancelar NFS-e e baixar o PDF de nota emitida pelo sistema.
- Configuração fiscal da empresa.
- Exportar e importar planilha de notas.
- Lista de pedidos descartados e restauração fora do aviso logo após o descarte.
- Solicitação da nota pelo cliente (recibo e página pública), que não muda.
- Paginação e busca no servidor (as listas carregam inteiras).

## Critérios de aceite
- [ ] As abas Pendentes e Lançadas mostram a contagem e o resumo (total e quantidade) coerentes com busca e filtros.
- [ ] A busca encontra por placa, cliente, e-mail, documento, serviço e número da nota; sem resultado, mostra "Nada encontrado" com "Limpar filtros".
- [ ] Os filtros de Pendentes (Sem CPF/CNPJ, Há 2 dias ou mais) e de Lançadas (Este mês, Mês passado, período livre) filtram corretamente; Lançadas abre em Este mês.
- [ ] Cada card mostra título, valor, cliente, documento, pagamento e datas conforme a aba, e as etiquetas corretas (tempo, Sem CPF/CNPJ, Possível duplicada, Lançada).
- [ ] Lançar nota com número e data válidos move o pedido para Lançadas e mostra o aviso com Desfazer; o CPF/CNPJ e o nome informados passam a aparecer no card.
- [ ] Documento inválido, número vazio ou repetido e data vazia ou futura são recusados com a mensagem no campo e nada é enviado.
- [ ] Lançar funciona só com número e data (sem código, chave nem PDF) e também com o PDF anexado.
- [ ] "Copiar dados para emitir" copia os dados do pedido e confirma ao usuário (ou informa que não foi possível copiar).
- [ ] Editar uma nota lançada salva as alterações e reflete no card e no detalhe.
- [ ] Desfazer lançamento exige o motivo, devolve a nota para Pendentes e registra o fato no histórico; não aparece em nota emitida pelo sistema.
- [ ] Descartar tira o pedido de Pendentes e o aviso com Desfazer o traz de volta.
- [ ] O detalhe mostra o histórico em ordem do mais recente ao mais antigo, e o alerta de possível duplicada quando houver.
- [ ] Carregando, vazio, erro com nova tentativa e acesso negado aparecem nos casos certos.
- [ ] Funciona no celular e no computador, nos temas claro e escuro, só por teclado, com foco visível e foco devolvido ao fechar diálogos.

## Métricas de sucesso (se aplicável)
Sem métricas numéricas. Sucesso = o lançamento da nota é feito inteiro no sistema, sem planilha ou anotação por fora, e pedidos sem CPF/CNPJ ou duplicados são vistos antes de emitir.

## Pontos em aberto
- **Data de emissão:** o back não a marca como obrigatória; o layout exige. Confirmar o comportamento do back sem ela.
- **Possível duplicada:** calculada no tela (sem campo no back); confirmar se o back passa a devolver o indicador.
- **Escopo manual:** assumido só o lançamento manual; a emissão pelo sistema fica para outra feature.
- **Dados pessoais:** documento e e-mail aparecem só para quem tem acesso e não vão para logs.
- **Token no `input.md`:** o arquivo contém um token real; revogar e remover antes de commitar.
