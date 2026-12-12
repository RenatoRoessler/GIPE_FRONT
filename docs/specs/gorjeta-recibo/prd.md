# PRD: Gorjeta Digital no Recibo da Saída

## Problema
Hoje o cliente que ficou satisfeito com o atendimento do operador não tem como agradecer pelo sistema: a gorjeta, quando existe, é em dinheiro e no balcão, sem registro e sem troco à mão. O back já oferece a gorjeta digital (o cliente escolhe o valor no recibo e paga por Pix direto para a conta do estacionamento), mas o recibo da saída ainda não mostra nada disso. Além disso, a configuração `gorjetaDigital` hoje não tem tela e não é enviada ao salvar, então a gorjeta não pode ser ligada nem fica preservada.

## Objetivo
Depois da saída, o cliente abre o recibo público (pelo QR code), escolhe um valor de gorjeta para o operador que deu a saída e paga por Pix, vendo a confirmação quando o pagamento é aprovado. O estacionamento decide se oferece ou não a gorjeta, e ligar/desligar essa opção nunca é desfeito por outro salvamento da configuração.

## Usuário-alvo
- **Cliente do estacionamento:** vê o recibo no celular, logo após pagar a saída (ou até o prazo definido pelo back, hoje 24 h depois da saída), e quer agradecer o operador de forma rápida, sem criar conta.
- **Administrador / gerente do estacionamento:** decide se a gorjeta digital fica ligada na sua empresa.
- **Operador:** é quem recebe a gorjeta; o cliente vê o primeiro nome dele no recibo.

## Requisitos funcionais
- RF1: Quando a gorjeta digital estiver disponível para o recibo, a página pública do recibo mostra um bloco de gorjeta com o primeiro nome do operador que deu a saída.
- RF2: O bloco oferece os valores sugeridos pelo back (padrão R$ 1, R$ 2 e R$ 5) e a opção "Outro", em que o cliente digita um valor livre, respeitando o mínimo e o máximo informados pelo back (padrão R$ 1,00 a R$ 100,00, duas casas decimais).
- RF3: O cliente que digita um valor fora do mínimo/máximo vê uma mensagem clara com os limites e não consegue confirmar.
- RF4: Ao confirmar o valor, o cliente recebe um Pix copia-e-cola (com a validade exibida) para pagar a gorjeta, com ação de copiar o código.
- RF5: Enquanto a gorjeta está pendente, a página acompanha o status do recibo e, quando o pagamento é confirmado, troca o Pix por uma confirmação de agradecimento mostrando o valor pago. Depois de paga, a gorjeta não pode mais ser alterada.
- RF6: Se a gorjeta já foi escolhida e ainda está pendente, o cliente que recarregar a página ou voltar depois vê o mesmo Pix e pode escolher outro valor, que gera um novo Pix.
- RF7: Se o estacionamento não tem conta de recebimento conectada, o back não devolve Pix; a página informa que não foi possível gerar o pagamento agora e permite escolher de novo, sem tratar como erro grave.
- RF8: Quando o prazo para dar gorjeta acabou, ou a gorjeta digital está desligada e o cliente nunca escolheu, o bloco não aparece. Quando a gorjeta já foi paga, aparece apenas a confirmação.
- RF9: Falhas (Pix não gerado na hora, muitas consultas, rede) mostram mensagem compreensível e permitem tentar de novo.
- RF10: Na tela de Configurações do estacionamento, administrador/gerente liga e desliga a gorjeta digital, com texto explicando que o cliente poderá dar gorjeta ao operador pelo recibo e que o valor vai direto para a conta de recebimento do estacionamento, com uma parte retida pelo Murel (percentual definido pelo back).
- RF11: Salvar qualquer configuração da empresa (incluindo ligar o recebimento online ou os serviços) preserva o estado atual da gorjeta digital, sem desligá-la.
- RF12: O recibo impresso/PDF não é alterado pela gorjeta: o bloco existe só na página pública interativa.

## Fora de escopo
- Listagem de gorjetas por operador/período e marcação de repasse ao operador (telas administrativas de acompanhamento). O back já oferece, mas fica para uma próxima versão.
- Tela de conexão da conta de recebimento (Mercado Pago/PagBank): tratada em outra feature; aqui só se reage à conta estar ou não conectada.
- Gorjeta em dinheiro ou em cartão; gorjeta para mais de um operador; gorjeta sem recibo.
- Envio de comprovante da gorjeta por e-mail (o back não envia).
- Definir sugestões, mínimo, máximo, prazo ou percentual do Murel: são regras do back.
- Notificar o operador sobre a gorjeta recebida.

## Critérios de aceite
- [ ] Com a gorjeta digital ligada e dentro do prazo, o recibo público mostra o nome do operador, as sugestões do back e "Outro".
- [ ] Com a gorjeta digital desligada (e sem gorjeta anterior), o recibo público não mostra o bloco.
- [ ] Escolher uma sugestão ou um valor livre válido gera o Pix copia-e-cola, com validade e botão de copiar.
- [ ] Valor abaixo do mínimo ou acima do máximo é bloqueado com mensagem indicando os limites.
- [ ] Quando o pagamento é aprovado, a página passa sozinha para a confirmação com o valor, sem recarregar manualmente.
- [ ] Recarregar a página com gorjeta pendente mostra o Pix existente; escolher outro valor gera novo Pix.
- [ ] Gorjeta paga não oferece nova escolha.
- [ ] Sem conta de recebimento conectada, o cliente vê aviso amigável e pode escolher de novo.
- [ ] Prazo encerrado: o bloco some (ou mostra só a confirmação, se já foi paga).
- [ ] Erros do back (400, 404, 429, rede) mostram mensagem útil e permitem nova tentativa.
- [ ] Em Configurações, o administrador liga e desliga a gorjeta digital e o estado persiste ao recarregar.
- [ ] Salvar outras configurações (servicos, recebimento online, entrada direta da câmera, campos do veículo) não altera o estado da gorjeta digital.
- [ ] O bloco funciona em celular, que é o contexto principal do cliente, e não aparece no PDF/impressão.

## Métricas de sucesso (se aplicável)
- Percentual de recibos abertos em que o cliente inicia uma gorjeta e percentual de gorjetas pagas entre as iniciadas.
- Número de estacionamentos que ligam a gorjeta digital.
- Zero ocorrências de gorjeta desligada por engano ao salvar a configuração.

## Pontos a confirmar
- Quais perfis podem ligar a gorjeta (assumido o mesmo de quem edita as demais configurações da empresa).

## Decisões
- RF10 e RF11 (chave em Configurações e preservação ao salvar) entram nesta versão — confirmado pelo usuário.
- A gorjeta também é oferecida na saída de mensalista (sem cobrança); o back decide pela disponibilidade devolvida no recibo, e o front só obedece — confirmado pelo usuário.
