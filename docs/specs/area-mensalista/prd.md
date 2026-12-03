# PRD: Área do Mensalista

Referência visual e de comportamento: protótipo `Área do Mensalista.html` (fornecido pelo solicitante).

## Problema
O mensalista não tem onde acompanhar o próprio contrato. Para saber quando vence, quanto deve, se o carro está no pátio ou para pagar, depende do balcão do estacionamento. Isso gera atraso no pagamento, contratos inativados e atendimento que poderia ser resolvido pelo próprio cliente.

## Objetivo
O mensalista entra com CPF ou CNPJ e senha, no próprio celular, e vê todos os seus contratos, os carros no pátio, o histórico de uso e de pagamentos, e paga a mensalidade por PIX sem falar com o balcão.

## Usuário-alvo
- **Mensalista** (pessoa física ou jurídica) com pelo menos um contrato aceito. Usa principalmente o celular, de forma rápida e esporádica, muitas vezes na saída do estacionamento. Pode ter contratos em mais de um estacionamento.
- **Administrador/gerente do estacionamento**, apenas para enviar o acesso ao app a um mensalista.

É um público diferente dos usuários internos do GIPE: tem conta e sessão próprias e não acessa nenhuma tela de gestão.

## Requisitos funcionais

### Acesso
- RF1: **Criar senha** pelo link recebido (e-mail ou logo após aceitar o contrato). Mostra nome, documento e e-mail mascarados; senha com mínimo de 8 caracteres e repetição. O link vale 7 dias e uma única vez. Ao concluir, entra no app.
- RF2: **Aceite do contrato**: ao aceitar, quem ainda não tem senha segue para "Crie sua senha"; quem já tem é informado de que o contrato já está no app.
- RF3: **Login** na mesma tela do sistema (`/login`), com o visual do protótipo para a equipe e para o mensalista, e um link para trocar de uma entrada para a outra. As contas e sessões seguem separadas. O mensalista entra com CPF ou CNPJ (inclusive alfanumérico), escolha entre pessoa física e jurídica, e opção "Manter conectado neste aparelho" (marcada por padrão; sessão de 90 dias, renovada com o uso).
- RF4: Sem "manter conectado", ao expirar a sessão a senha é pedida novamente.
- RF5: **Esqueci a senha**: informa o documento; a confirmação é sempre a mesma, exista a conta ou não. O link vale 1 hora e uma vez; redefinir desconecta todos os aparelhos.
- RF6: Erros de login são genéricos. Após 5 senhas erradas a conta fica bloqueada por 15 minutos.

### Início
- RF7: Saudação com o nome e a quantidade de carros no pátio.
- RF8: Aviso de mensalidades para pagar (vencendo em até 5 dias, vencidas, primeiro pagamento ou reativação), com atalho para Pagamentos.
- RF9: Um comprovante por carro no pátio: placa, modelo, cor, contrato e estacionamento, entrada, permanência, número do ticket, prisma (quando houver), QR Code e código para a saída, e o valor (zero para coberto pela mensalidade).
- RF10: Entrada como **avulso** (sem vaga, fora do dia ou contrato inativo) é destacada, com valor atual e próxima faixa.
- RF11: A tela se atualiza sozinha; quando a saída é registrada, o carro some e passa para Utilização.
- RF12: Sem carros no pátio, há uma explicação e atalho para Utilização.

### Contratos
- RF13: Lista agrupada por estacionamento, com tipo, placas, situação (em dia, vencendo, vencida, aguardando primeiro pagamento, reativação liberada, inativo) e indicação de carro no pátio.
- RF14: **Detalhe**: carros no pátio, mensalidade, dados do contrato (contratante, documento mascarado, tipo, valor, dias, horário, vagas, adesão), veículos e atalho para os outros contratos.
- RF15: **Contrato aceito**: texto integral, versão, data de aceite e código de integridade.

### Utilização
- RF16: Entradas e saídas por período (mês atual, mês anterior, 3 meses), agrupadas por dia, com total de entradas e tempo no pátio. Carros ainda no pátio aparecem no topo; saída em outro dia e passagem avulsa (com valor pago) são identificadas.
- RF17: Quando o período passar do limite de registros, informar que as passagens mais antigas ficaram de fora.

### Pagamentos
- RF18: Cobranças em aberto de todos os contratos (vencimento mais próximo primeiro) e histórico. O menu mostra a quantidade para pagar agora (a mesma do aviso do Início), e nada quando não houver.
- RF19: O botão "Pagar com PIX" só aparece quando o pagamento pelo app está disponível; fora da janela, informar o dia em que abre. Quando não houver data (ex.: o estacionamento não recebe pelo app), orientar a pagar no estacionamento.
- RF20: **PIX**: valor, QR Code, copia e cola e horário de expiração (15 minutos). Voltar à tela com o PIX ainda válido mostra o mesmo PIX. Avisar que, enquanto o PIX valer, o balcão não recebe aquela mensalidade.
- RF21: A confirmação aparece sozinha, com valor, forma e próximo vencimento.
- RF22: PIX expirado permite gerar outro. PIX cancelado é informado. Pagamento feito depois da baixa no estacionamento informa que o estacionamento fará a devolução.

### Conta
- RF23: Nome, documento e e-mail mascarados e informação da sessão neste aparelho.
- RF24: **Trocar senha** (senha atual e nova); os outros aparelhos são desconectados e este continua.
- RF25: **Sair**, com confirmação.

### Estacionamento (gestão)
- RF26: Na área de mensalistas, administrador/gerente pode **enviar o acesso ao app** a um mensalista com contrato aceito, vendo o e-mail mascarado de destino e se ele já tinha conta.
- RF27: No cadastro de mensalista, ao informar um CPF/CNPJ já usado na empresa, avisar quem é e se já tem acesso ao app.

### Gerais
- RF28: Navegação principal com Início, Contratos, Utilização, Pagamentos e Conta.
- RF29: Pensado para celular, funcionando também no computador.
- RF30: Toda tela trata carregamento, vazio e erro, com opção de tentar novamente.

## Fora de escopo
- Painel lateral do protótipo (pular telas, simulações, "Balcão do estacionamento") e a barra de status simulada.
- Aviso do balcão sobre "PIX em andamento pelo app" nas telas internas (verificar como item separado).
- Edição de dados, veículos ou contrato pelo mensalista.
- Cancelamento de contrato e pedido de reativação pelo app.
- Pagamento por cartão ou boleto, e pagamento da permanência avulsa pelo app.
- Notificações push e funcionamento offline.
- Conexão da conta de recebimento (Mercado Pago/PagBank) pelo estacionamento.

## Critérios de aceite
- [ ] Do aceite do contrato (ou do link enviado) é possível criar a senha e entrar.
- [ ] Login funciona com CPF e CNPJ; documento ou senha errados mostram mensagem genérica.
- [ ] Com "manter conectado", fechar e reabrir o app mantém a sessão; sem, a senha é pedida após expirar.
- [ ] A sessão do mensalista não dá acesso a telas de gestão, e a sessão de usuário interno não é afetada por ela.
- [ ] Contratos de estacionamentos diferentes aparecem na mesma conta, agrupados.
- [ ] Um carro no pátio aparece no Início com QR Code legível pelo operador e some após a baixa.
- [ ] Utilização alterna entre os três períodos com totais corretos.
- [ ] Um PIX gerado é confirmado na tela sem recarregar; expirado permite gerar outro.
- [ ] O botão de pagar não aparece quando o pagamento pelo app não está disponível.
- [ ] Trocar senha e sair funcionam, e as telas internas deixam de abrir após sair.
- [ ] Todas as telas do protótipo existem e são utilizáveis em 360 px de largura sem rolagem horizontal.

## Métricas de sucesso
- Percentual de mensalidades pagas pelo app.
- Redução de contratos inativados por atraso.
- Percentual de mensalistas com acesso criado após aceitar o contrato.

## Dependências e pontos em aberto
- O backend já publica os serviços da área do mensalista (Swagger consultado em 03/12/2026). O formato das respostas só está descrito em texto e precisa ser conferido com a API real.
- **Endereço dos links de e-mail**: o Swagger informa o link de aceite do contrato, mas não o endereço usado nos links de criar e de redefinir senha. Confirmar com o backend antes do Tech Spec.
- Pagamento por PIX depende de o estacionamento ter o recebimento digital ligado e a conta conectada.
