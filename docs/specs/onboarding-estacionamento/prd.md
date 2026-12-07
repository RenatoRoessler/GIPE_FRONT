# PRD: Primeiro acesso do estacionamento (implantação guiada)

Origem: `../input.md`. Protótipo de referência: `prototipo.html` (nesta pasta).

Não confundir com `../primeiro-acesso` (troca da senha temporária) nem com `../onboarding` (tour pelos módulos).

## Problema
Depois do cadastro, o estacionamento cai no sistema sem as regras de entrada revisadas e sem tabela de preços, e precisa descobrir sozinho onde configurar cada coisa antes de atender o primeiro carro.

## Objetivo
No primeiro acesso, um fluxo guiado leva o responsável a deixar o pátio pronto: revisar as regras do dia a dia, criar a primeira tabela de preços e, se quiser, conectar uma conta para receber pagamento online. Leva cerca de 5 minutos e o progresso não se perde.

## Usuário-alvo
Administrador de um estacionamento recém-cadastrado, principalmente no celular. Os demais perfis não veem o fluxo.

## Requisitos funcionais
- RF1: O Administrador de um estacionamento sem tabela de preços é levado ao fluxo ao entrar. Pode sair antes de concluir; o fluxo volta no próximo acesso.
- RF2: A tela inicial mostra os 4 passos, o progresso ("1 de 4"), o que está feito, o passo atual, o que é opcional e o botão para continuar. O passo 1 (cadastro do estacionamento) já aparece feito.
- RF3: Os passos mostram sua posição ("Passo 2 de 4"), uma barra de progresso e permitem voltar.
- RF4: **Regras do dia a dia:** modelo, cor e número do prisma na entrada, e serviços (lava-rápido). Começa com modelo e cor ligados. A placa é sempre obrigatória. "Salvar e continuar" grava sem alterar as demais configurações.
- RF5: **Tabela de preços:** primeira tabela, válida todos os dias e para todas as categorias, que começa preenchida com os valores de exemplo do protótipo, com faixas (adicionar e remover), diária (período, valor e adicional) e tolerâncias (entrada e alteração de faixa).
- RF6: A tabela tem um simulador de permanência que mostra o valor estimado e como foi calculado, ajustando de 1 em 1 minuto.
- RF7: **Pagamento online (opcional):** conectar e desconectar a conta do Mercado Pago, mostrando só "Conectada" (sem o nome da conta), ligar ou desligar o Recebimento Digital quando conectada, ou pular.
- RF8: Ao concluir ou pular o passo 4, o sistema confirma que o pátio está aberto e leva ao pátio.
- RF9: O que foi salvo permanece se o usuário sair; ao voltar, o fluxo retoma no primeiro passo pendente.
- RF10: Falha ao carregar ou salvar mostra a mensagem, preserva o que foi digitado e permite tentar de novo.
- RF11: A aparência e os textos seguem o protótipo, com os ajustes: sem PagBank; "Mais › Configurações" no lugar de "Mais › Pagamentos"; "Ainda não tenho conta no Mercado Pago".
- RF12: O suporte é o WhatsApp divulgado no site da Murel, (19) 99221-5384. "Ainda não tenho conta" também leva a ele.

## Fora de escopo
- PagBank e o nome da conta conectada.
- Cadastro do estacionamento (já feito na adesão).
- Horários por dia, categorias específicas e convênios na tabela de preços.
- O tour pelos módulos e a troca de senha temporária.

## Critérios de aceite
- [ ] Um estacionamento novo vê o fluxo ao entrar; um já configurado não vê.
- [ ] As 4 telas correspondem ao protótipo no celular e continuam utilizáveis no computador.
- [ ] As regras salvas aparecem em Configurações.
- [ ] A tabela criada aparece em Preços e é usada na primeira saída.
- [ ] É possível pular o pagamento online e abrir o pátio.
- [ ] Sair no meio e voltar mantém o que foi salvo.
- [ ] O fluxo é utilizável por teclado e leitor de tela.

## Métricas de sucesso
- Estacionamentos novos que concluem os passos 2 e 3.
- Tempo entre o cadastro e a primeira entrada registrada.

## Pontos a confirmar
- A API já cria uma tabela "Padrão - Sistema" para empresa nova? Se criar, "sem tabela de preços" nunca será verdade e o gatilho precisa de outro critério.
