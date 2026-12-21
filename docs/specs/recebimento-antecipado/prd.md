# PRD: Recebimento antecipado

**Status:** Rascunho
**Autor:** Renato Roessler
**Data:** 2026-12-21
**Versão:** 1.0

---

## Problema

Hoje o operador só cobra na saída. Em muitos casos o cliente quer ou precisa pagar logo na chegada (cliente que vai ficar um período fechado, evento, estacionamento sem cancela, cliente que prefere deixar tudo resolvido). Não existe um jeito de registrar esse recebimento no momento da entrada: o operador anota por fora, o caixa não reflete o dinheiro recebido e, na saída, o sistema não sabe que o cliente já pagou, gerando risco de cobrança em duplicidade ou de liberação sem cobrança.

## Objetivo

Logo após registrar a entrada de um veículo, o operador consegue cobrar antecipadamente um período escolhido (1h, 2h, 3h ou diária), em uma forma de pagamento à escolha, vendo até que horas o cliente pode sair sem pagar mais, e o valor recebido fica registrado para ser considerado na saída.

## Usuário-alvo

Operadores da portaria e do caixa (Administrador, Gerente, Caixa e Manobrista), geralmente no celular, com o cliente ao lado e pouco tempo por atendimento, na tela de "Registrar entrada" que mostra o Comprovante Digital da entrada recém-registrada.

## Requisitos funcionais

- RF1: a tela de entrada registrada (a que mostra "Entrada registrada" e o Comprovante Digital) passa a ter o botão **Receber Antecipado**, posicionado antes de "Concluir". "Concluir" continua funcionando como hoje, e quem não quer cobrar antecipado não é obrigado a passar pelo novo fluxo.
- RF2: o botão abre a tela de cobrança antecipada na **versão 1** do protótipo "Cobrar antecipado - 3 versões" (arquivo de design de referência, fora do repositório): cabeçalho com número do ticket e placa; seleção compacta de período ("Por quanto tempo?") com as opções em linha (1h, 2h, 3h e Diária), cada uma com o seu valor, até 4 por linha, quebrando em mais linhas quando a tabela tiver mais de 4 faixas (a de teste, com 7, fica em 2 linhas); resumo do período escolhido com o valor e o horário limite ("Pode sair até HH:MM"); escolha da forma de pagamento; aviso explicativo; botão de confirmação.
- RF3: as opções de período e seus valores vêm da tabela de preço do pátio do veículo (endpoint de consulta da tabela de preço do pátio). A tela não calcula nem inventa valores. A consulta (verificada no ambiente real) devolve uma lista de faixas, cada uma com limite em minutos, valor, indicação de diária e o **horário limite de saída já calculado** pelo servidor. O número de faixas varia por tabela (a de teste tem 7: de 1h a 6h e uma diária de 12h), portanto a tela mostra as faixas que vierem, não só 1h, 2h, 3h e diária.
- RF4: ao abrir a tela, um período já vem selecionado como padrão (no protótipo, 2h) e o botão de confirmação já mostra o valor correspondente. [A CONFIRMAR qual é o padrão quando a tabela não tem faixa de 2h]
- RF5: ao trocar o período, o resumo, o horário limite ("Pode sair até") e o texto do botão se atualizam imediatamente. O horário limite é o que o servidor devolve para a faixa (a tela não o calcula). Ele é contado a partir da **hora da entrada** do veículo e pode cair no dia seguinte (por exemplo, diária de 12h com entrada às 17:20 vale até 05:20); nesse caso a tela deixa claro que é no dia seguinte.
- RF6: a forma de pagamento oferece Dinheiro, Pix, Crédito e Débito, com uma delas selecionada por padrão (no protótipo, Pix). O botão de confirmação sempre diz o valor e a forma escolhidos, por exemplo "Receber R$ 18,00 no Pix".
- RF7: o aviso na tela explica a regra: o carro continua no pátio e, se passar do horário limite, o cliente paga só a diferença na saída. O horário citado no aviso acompanha o período escolhido.
- RF8: ao confirmar, o sistema registra o pagamento antecipado do veículo no pátio com o valor do período escolhido e a forma de pagamento escolhida (endpoint de pagamento antecipado do pátio, enviando valor e forma de pagamento, autenticado como o restante do sistema).
- RF9: enquanto o pagamento é enviado, o botão fica em estado de carregamento e não aceita novo clique, para não registrar duas vezes.
- RF10: em caso de sucesso, o operador vê uma confirmação clara do recebimento (valor, forma e horário limite) e segue para encerrar o atendimento; o pagamento passa a aparecer na saída do veículo como valor pago antecipadamente (ver `docs/specs/saida-valor-antecipado/`).
- RF11: em caso de falha (rede, erro do servidor, permissão, pagamento recusado), o operador vê uma mensagem em linguagem clara, a tela permanece aberta com as escolhas preservadas e ele pode tentar de novo ou voltar sem cobrar. Nada é dado como pago se o servidor não confirmou.
- RF12: o operador consegue voltar da tela de cobrança para a tela de entrada registrada sem registrar pagamento algum.
- RF13: se a tabela de preço não carregar ou vier vazia, a tela explica o problema, oferece tentar de novo e não permite confirmar cobrança sem valor.
- RF14: o botão **Receber Antecipado** só aparece para perfis que podem registrar pagamentos. [A CONFIRMAR as permissões necessárias]
- RF15: a tela é utilizável só pelo celular (alvos de toque confortáveis, sem rolagem horizontal), é navegável por teclado e anunciada por leitor de tela: a opção de período e a forma de pagamento escolhidas são identificáveis sem depender só de cor, e o resultado (sucesso ou erro) é anunciado.

## Fora de escopo

- As versões 2 e 3 do protótipo (lista vertical de períodos e cartão de preço grande com alternância Por hora/Diária).
- Cobrar antecipado em outros momentos além da tela de entrada registrada (por exemplo, a partir do pátio ou da busca do veículo). [A CONFIRMAR se isso é desejado numa próxima versão]
- Valor livre digitado pelo operador: só valem os períodos da tabela de preço.
- Gerar cobrança Pix (QR/copia e cola) ou integrar maquininha: o operador apenas registra a forma pela qual recebeu.
- Estorno ou edição do pagamento antecipado depois de registrado.
- Recibo ou nota fiscal do recebimento antecipado.
- Mudar regras de cálculo de preço, convênio e serviços.
- Alterar a exibição do pagamento antecipado na saída (já coberta pelo PRD de valor antecipado na saída).

## Critérios de aceite

- [ ] Dado a entrada recém-registrada, então a tela mostra o botão "Receber Antecipado" além de "Concluir", e "Concluir" segue encerrando o fluxo como hoje.
- [ ] Dado que o operador toca em "Receber Antecipado", então abre a tela de cobrança antecipada com ticket e placa do veículo, os períodos da tabela de preço com seus valores e um período e uma forma de pagamento já selecionados.
- [ ] Dado a tabela do pátio com 7 faixas (1h R$ 5,00 até 6h R$ 30,00 e diária R$ 40,00), então todas aparecem com seus valores, e a diária é identificada como tal; as 7 opções aparecem em 2 linhas (4 + 3), sem rolagem lateral.
- [ ] Dado um veículo que entrou às 17:20 e a faixa de 2h de R$ 10,00, então o operador vê "R$ 10,00", "Pode sair até 19:20" e o botão "Receber R$ 10,00 no Pix" (com Pix selecionado).
- [ ] Dado que ele troca para Dinheiro e depois para 3h, então o botão passa a "Receber R$ 15,00 em dinheiro" (ou equivalente) e o horário limite se atualiza.
- [ ] Dado que ele confirma, então o servidor recebe o valor do período e o código da forma de pagamento escolhida, e o botão fica bloqueado até a resposta.
- [ ] Dado sucesso, então o operador vê a confirmação do recebimento e, na saída desse veículo, o valor aparece como pago antecipadamente.
- [ ] Dado falha ao registrar, então aparece mensagem clara, a tela mantém as escolhas e permite tentar de novo; o pagamento não é dado como feito.
- [ ] Dado que a tabela de preço falha ou vem vazia, então aparece a mensagem com "Tentar de novo" e não é possível confirmar.
- [ ] Dado que o operador volta sem confirmar, então nenhum pagamento é registrado.
- [ ] Dado leitor de tela, teclado e celular estreito, então a tela é navegável, as seleções são identificáveis sem cor e não há rolagem horizontal (WCAG 2.2 AA).

## Métricas de sucesso

- Parcela das entradas em que o operador usa "Receber Antecipado" (adoção).
- Tempo entre tocar em "Receber Antecipado" e ver o recebimento confirmado (meta de referência: menos de 15 segundos).
- Redução de divergências no caixa e de cobranças em duplicidade na saída para veículos pagos antecipadamente.
- Taxa de erro ao registrar pagamento antecipado.

## Questões em aberto

1. Há convênio ou categoria de veículo que mude a tabela devolvida? (Decidido: a seleção mostra até 4 opções por linha e quebra em mais linhas quando houver mais de 4, ver RF2.)
2. O horário limite vem do servidor e conta a partir da entrada (confirmado na consulta). Falta saber se ele continua valendo se o operador demorar para cobrar, e que o protótipo mostra diária até 23:59 enquanto a tabela real tem diária de 12h.
3. Quais perfis podem receber antecipado.
4. Qual o período padrão ao abrir a tela.
5. Confirmar o mapeamento das formas para os códigos já usados no sistema (Dinheiro 1, Pix 2, Débito 3, Crédito 4).
6. O PDF de referência fica fora do repositório; vale copiar para `docs/specs/recebimento-antecipado/` para a etapa de design?
