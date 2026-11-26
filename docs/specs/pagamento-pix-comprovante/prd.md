# PRD: Pagamento via Pix no Comprovante do Cliente

**Status:** Rascunho  
**Autor:** Renato Roessler  
**Data:** 2026-11-26  
**Versão:** 1.0

---

## 1. Objetivo

Permitir que o cliente pague a permanência por Pix, pelo celular, direto na página pública do comprovante de entrada, antes de chegar à saída. Depois de pago, a página confirma o pagamento, mostra até quando a saída está liberada e mantém à mão o QR de saída.

## 2. Contexto e Motivação

Hoje o cliente só paga na saída, com o operador, o que gera fila e atendimento demorado. O comprovante público do cliente já mostra tempo e valor até o momento, mas não oferece como pagar. O back passou a oferecer pagamento digital por Pix (empresa com recebimento digital ligado e conta de recebimento conectada), então falta a parte do cliente: ver que pode pagar, obter o Pix, pagar e saber que foi confirmado.

O layout de referência foi entregue em HTML (`murel-comprovante-pix.html`, fora do repositório) com três estados da mesma página: **ticket**, **pagar com Pix** e **pago**. A implementação deve ser igual a esse exemplo.

## 3. Usuários-Alvo

| Perfil | Necessidade | Contexto de uso |
|--------|-------------|-----------------|
| Cliente do estacionamento | Pagar antes de ir ao portão e sair sem fila | No celular, com o comprovante aberto, ainda estacionado ou a caminho do carro |
| Operador (portaria) | Receber o veículo já pago e liberar a saída sem cobrar de novo | Atendimento na saída |
| Responsável pela empresa | Receber o dinheiro na própria conta do provedor e ver o pagamento nos relatórios | Acompanhamento no dashboard |

A página continua pública: o cliente não faz login e não informa valor.

## 4. Escopo

### Dentro do Escopo
- Bloco de pagamento antecipado por Pix no comprovante, exibido só quando a empresa permite.
- Tela de pagamento com valor, validade do código, código Pix copia e cola e QR do Pix.
- Acompanhamento automático do pagamento, com atualização periódica, até a confirmação.
- Tela de pagamento confirmado: saída liberada até determinado horário, QR de saída marcado como pago e recibo resumido.
- Estados de erro, expiração e indisponibilidade do pagamento.

### Fora do Escopo
- Configurar o recebimento digital da empresa (conexão com Mercado Pago ou PagBank, percentual do Murel).
- Outros meios de pagamento pelo cliente (cartão, boleto).
- Cliente informar ou alterar o valor.
- Estorno ou cancelamento de Pix pelo cliente.
- Baixar o recibo em PDF, se o back ainda não oferecer essa consulta (ver Pontos em aberto).
- Mudar o recebimento do pagamento no caixa: o pagamento digital não entra no caixa do operador.

## 5. Requisitos Funcionais

### RF-01: Exibir ou ocultar o pagamento por Pix
**Critério de aceite:**
- Dado que o comprovante informa que o pagamento digital está disponível, quando a página carrega, então mostra o bloco "Pagamento antecipado" com o valor e o botão "Pagar … com Pix".
- Dado que o pagamento digital não está disponível, então o bloco e o botão não aparecem e o comprovante segue como hoje.
- Dado que o pagamento digital não está disponível, então nenhuma chamada de pagamento é feita.

### RF-02: Explicar o pagamento antecipado
**Critério de aceite:**
- Dado o bloco de pagamento, então ele informa o valor a pagar e até quando a saída fica liberada com esse valor.
- Dado que o valor ainda pode subir depois desse horário, então o bloco avisa que só a diferença será cobrada na saída.
- Dado que o valor não sobe mais, então o aviso de diferença não aparece.

### RF-03: Gerar o Pix
**Critério de aceite:**
- Dado que o cliente toca em pagar com Pix, quando o pedido é feito, então a página mostra a tela de pagamento com valor, empresa, placa, horário até o qual a saída fica liberada, código copia e cola e QR do Pix.
- Dado que o cliente não informa valor, então o valor exibido é sempre o que vem do sistema.
- Dado que o cliente volta e toca em pagar de novo com o Pix ainda válido, então vê o mesmo Pix, sem gerar outro.
- Dado que o pedido está em andamento, então o botão fica indisponível e indica progresso, sem permitir duplo envio.

### RF-04: Pagar com o código
**Critério de aceite:**
- Dado a tela de pagamento, quando o cliente toca em copiar, então o código Pix vai para a área de transferência e o botão confirma "Código copiado" por instantes.
- Dado que a cópia não é possível no aparelho, então o código continua visível e selecionável.
- Dado o QR do Pix, então ele pode ser lido por outro aparelho e leva ao mesmo pagamento.

### RF-05: Validade do código
**Critério de aceite:**
- Dado a tela de pagamento, então mostra uma contagem regressiva da validade do código.
- Dado que a validade chega a zero sem pagamento, então a página avisa que o código expirou e oferece gerar um novo.
- Dado um novo código, então o valor e o horário de liberação mostrados são os do novo pedido.

### RF-06: Acompanhar o pagamento
**Critério de aceite:**
- Dado a tela de pagamento aberta, então a página consulta o comprovante a cada poucos segundos para saber se o pagamento foi confirmado, e mostra "Aguardando pagamento" anunciado a leitores de tela.
- Dado que o status do pagamento muda para pago, então a página vai sozinha para a tela de pagamento confirmado.
- Dado que a aba fica em segundo plano, então as consultas não sobrecarregam o servidor e, ao voltar, a página consulta de novo imediatamente.
- Dado que o servidor limita as consultas, então a página reduz o ritmo e não mostra erro técnico ao cliente.
- Dado que o cliente volta ao ticket durante a espera, então a consulta continua e, se o pagamento for confirmado, o ticket já aparece como pago.

### RF-07: Pagamento confirmado
**Critério de aceite:**
- Dado que o pagamento foi confirmado, então a página mostra "Pago · saída liberada", o horário limite e o tempo restante até ele.
- Dado a tela de pago, então mostra o QR de saída do ticket com selo "PAGO" e o código do ticket.
- Dado a tela de pago, então mostra o recibo resumido: valor, forma (Pix), data e hora do pagamento, placa e identificador do Pix.
- Dado que o limite de liberação pode ser ultrapassado, então um aviso explica que, passando do horário, só a diferença é cobrada na saída.
- Dado que o cliente reabre o comprovante depois de pagar, então ele já abre no estado de pago.

### RF-08: Falhas e indisponibilidade
**Critério de aceite:**
- Dado que o pagamento deixou de estar disponível (recebimento desligado, conta desconectada), quando o cliente tenta pagar, então vê uma mensagem clara de que o Pix não está disponível agora e que pode pagar na saída.
- Dado que o ticket não existe ou já foi encerrado, então vê mensagem de ticket indisponível, sem erro técnico.
- Dado falha de rede ou do servidor ao gerar o Pix, então vê mensagem de que não foi possível e a opção de tentar de novo, mantendo o ticket acessível.
- Dado falha ao consultar o status durante a espera, então a página tenta de novo sozinha e só avisa o cliente se a falha persistir.

### RF-09: Ticket com valor coerente
**Critério de aceite:**
- Dado que o cliente já pagou, quando o ticket aparece, então o bloco de pagamento antecipado não oferece pagar de novo.
- Dado que o valor do comprovante mudou desde o último pedido, então o valor mostrado no botão é o atual do comprovante, e o Pix mostrado na tela de pagamento é o do pedido.

## 6. Requisitos Não-Funcionais

- **Performance:** abertura da tela de pagamento em poucos segundos em rede móvel; a atualização periódica não deve travar a página nem gastar bateria desnecessariamente.
- **Acessibilidade:** WCAG 2.2 nível AA; mudanças de status anunciadas (`aguardando`, `pago`, `expirado`); alvos de toque de pelo menos 44px; foco gerenciado ao trocar de tela.
- **Compatibilidade:** celulares (uso principal) e computadores; layout, tipografia e cores iguais ao exemplo de referência (tema claro do cliente).
- **Segurança:** pagamento e consulta funcionam só com o código de 8 caracteres do ticket; a página não exibe dados além dos do próprio ticket; o código e o Pix copia e cola não são registrados além do necessário.
- **Confiabilidade:** respeitar o limite de consultas por IP do servidor; o valor mostrado nunca é calculado pelo cliente.

## 7. Fluxos Principais

### Fluxo 1: Cliente paga com Pix
1. Cliente abre o comprovante pelo QR/link e vê o bloco "Pagamento antecipado".
2. Toca em "Pagar R$ X com Pix".
3. Vê o valor, o código copia e cola, o QR e a contagem de validade.
4. Copia o código e paga no app do banco.
5. A página, atualizando sozinha, confirma e mostra "Pago · saída liberada".
6. Na saída, mostra o QR com selo "PAGO".

### Fluxo 2: Código expira
1. Cliente deixa a tela de pagamento aberta e a validade chega a zero.
2. Página avisa que expirou e oferece gerar novo código.
3. Cliente gera novo código e segue o Fluxo 1.

### Fluxo 3: Pagamento indisponível
1. Empresa sem recebimento digital: o comprovante não mostra o bloco de Pix.
2. Cliente paga na saída, como hoje.

### Fluxo 4: Passou do horário liberado
1. Cliente pagou, mas só sai depois do horário limite.
2. Na saída, o operador cobra apenas a diferença.
3. O aviso na tela de pago já informava isso.

## 8. Critérios de Sucesso

| Métrica | Baseline | Meta |
|---------|----------|------|
| Comprovantes em que o cliente consegue pagar por Pix | Não existe | Funcional nas empresas com recebimento digital ligado |
| Pagamentos confirmados na página sem ação do cliente | Não existe | 100% dos Pix pagos aparecem como pagos em segundos |
| Saídas pagas antecipadamente por Pix | 0 | A acompanhar após a entrega (sem meta definida) |

## 9. Dependências e Riscos

| Dependência/Risco | Impacto | Mitigação |
|-------------------|---------|-----------|
| O comprovante do cliente precisa trazer o bloco de pagamento digital (disponibilidade, e depois valor, validade e status) | Alto | Confirmar com o back os campos exatos; sem eles a página não oferece o Pix (RF-01) |
| A resposta do pedido de pagamento precisa trazer código copia e cola, QR/BR Code, valor, validade, "cobre até" e identificador; os nomes dos campos não constam no exemplo recebido [A CONFIRMAR com o back] | Alto | Alinhar o contrato antes do Tech Spec |
| Limite de consultas por IP no endpoint público | Médio | Intervalo de atualização moderado e recuo quando limitado (RF-06) |
| O valor pode mudar entre a exibição e o pagamento | Médio | O valor do Pix já considera o fim da validade; a página mostra o do pedido (RF-03, RF-09) |
| Pagamento confirmado depois que o código expirou ou o ticket foi encerrado | Médio | Definir o tratamento com o back; a página só reflete o status que ele devolve |
| Frequência de atualização ideal ("a cada x segundos") não definida | Baixo | Assumido intervalo curto e configurável; confirmar o valor com o produto |
| O arquivo `input.md` traz um token de acesso real de usuário | Alto | Não copiar para specs ou código; recomenda-se revogá-lo. O endpoint de pagamento é público e não precisa dele |
| Dinheiro de Pix vai direto à conta do estacionamento e não passa pelo caixa | Baixo | Já definido pelo back; aparece nos relatórios (dashboard) |

## 10. Referências

- Exemplo de layout: `murel-comprovante-pix.html` (estados ticket, pix e pago; pasta Downloads do solicitante).
- Descrição dos endpoints: `docs/specs/input.md` (consulta do comprovante com bloco de pagamento digital e pedido de pagamento do cliente).
- Comprovante público da entrada: `docs/specs/qrcode-entrada/`.
- Recibo público da saída: `docs/specs/recibo-publico/`.
- Configuração de pagamento da empresa: `docs/specs/config-pagamento-empresa/`.

---

## Pontos em aberto

- **Intervalo de atualização:** o pedido diz "a cada x segundos"; sugestão de 3 a 5 segundos na tela de pagamento e mais espaçado fora dela. Confirmar.
- **Comprovante em PDF após pagar:** o exemplo traz "Baixar recibo"; confirmar se o back oferece isso para o pagamento Pix ou se fica para uma próxima versão.
- **Botões "Como chegar" e "WhatsApp"** do ticket do exemplo: confirmar se já existem no comprovante atual ou se entram nesta entrega.
- **Pix pago após expirar:** o que o comprovante devolve nesse caso e como a página deve se comportar.
