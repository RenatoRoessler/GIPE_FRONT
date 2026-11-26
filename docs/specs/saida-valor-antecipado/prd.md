# PRD: Valor pago antecipado na saída de veículos

**Status:** Rascunho  
**Autor:** Renato Roessler  
**Data:** 2026-11-26  
**Versão:** 1.0

---

## Problema

O cliente já pode pagar a permanência por Pix pelo comprovante, antes de chegar à saída (ver `docs/specs/pagamento-pix-comprovante/`). Quando ele chega ao portão, a tela de saída do operador não deixa claro que parte do valor já foi paga: o operador vê só um valor a cobrar e não sabe por quê ele é menor que o da tabela, nem quanto, como e quando o cliente pagou. Isso gera dúvida no atendimento ("por que cobra R$ 5,00 se a tabela dá R$ 10,00?"), risco de cobrar duas vezes ou de liberar sem cobrar a diferença, e desconfiança do cliente que acabou de pagar.

## Objetivo

Quando o veículo tem pagamento antecipado, a tela de saída mostra de forma clara quanto já foi pago, por qual forma e quando, e qual é o valor que ainda falta cobrar, sem alterar o fluxo de saída de quem não pagou antecipado.

## Usuário-alvo

Operadores da portaria e do caixa (Administrador, Gerente, Caixa e Manobrista) no momento em que o cliente retira o veículo, geralmente no celular ou tablet, com fila e pouco tempo por atendimento. Indiretamente, o cliente que pagou antes e espera sair sem pagar de novo.

## Dados disponíveis (exemplo da consulta de saída)

Para um veículo com Pix antecipado, a consulta de saída devolve, entre outros: valor da permanência calculado agora (R$ 10,00), **valor a cobrar** (R$ 5,00), **valor pago antecipado** (R$ 5,00), **forma do pagamento antecipado** (código 2) e **data e hora do pagamento antecipado** (26/11/2026, 18:22). Sem pagamento antecipado, esses campos não vêm preenchidos.

Interpretação adotada neste PRD (a confirmar com o back): o valor a cobrar é o valor calculado menos o que já foi pago, e a forma de código 2 é Pix.

## Requisitos funcionais

- RF1: quando o veículo tem valor pago antecipado maior que zero, a fase de dados e pagamento da saída mostra um bloco "Pago antecipadamente" com o valor pago, a forma de pagamento e a data e hora do pagamento.
- RF2: o resumo do valor mostra, em linhas distintas e na ordem de leitura, o valor total da permanência (e serviços, quando houver), o valor já pago antecipadamente e o **valor a cobrar agora**, com o valor a cobrar em maior destaque.
- RF3: o valor a cobrar exibido é o que o sistema devolve para cobrança; a tela não recalcula o valor por conta própria.
- RF4: a forma de pagamento antecipada aparece pelo nome (por exemplo, Pix), nunca pelo código; um código desconhecido aparece de forma neutra, sem quebrar a tela.
- RF5: quando o valor pago antecipado cobre todo o valor devido (valor a cobrar zero), a tela deixa explícito que não há nada a cobrar e o operador consegue confirmar a saída sem escolher forma de pagamento nem informar valor recebido. [A CONFIRMAR o comportamento atual quando o valor é zero]
- RF6: quando ainda há diferença a cobrar, a forma de pagamento e o valor recebido (dinheiro e troco) funcionam como hoje, mas valem para o valor a cobrar, não para o total.
- RF7: o valor e o bloco de pagamento antecipado se atualizam junto com o valor e a permanência, que já são recalculados enquanto a fase de dados está aberta e antes de confirmar. Se o valor a cobrar mudou desde a última exibição, o novo valor é mostrado e é preciso confirmar de novo.
- RF8: o recibo da saída registra o valor pago antecipadamente, de modo que o operador e o cliente vejam o total, o que foi pago antes e o que foi pago na saída. [A CONFIRMAR se o recibo atual deve mudar]
- RF9: sem pagamento antecipado (campos ausentes, nulos ou zero), a tela de saída fica exatamente como hoje, sem bloco, sem linha extra e sem mensagem.
- RF10: o bloco é compreensível sem depender só de cor, é anunciado a leitores de tela junto com o valor a cobrar e cabe na tela do celular sem rolagem horizontal.

## Fora de escopo

- Gerar, cobrar ou consultar o Pix (isso é do comprovante do cliente).
- Estornar ou editar o pagamento antecipado na saída.
- Mudar regras de cálculo de preço, convênio ou serviços.
- Mostrar o pagamento antecipado em relatórios, dashboard ou fechamento de caixa.
- Mudar o fluxo de busca e localização do veículo.

## Critérios de aceite

- [ ] Dado um veículo com R$ 5,00 pagos antecipadamente por Pix às 18:22, quando o operador chega à fase de dados e pagamento, então vê "Pago antecipadamente", R$ 5,00, Pix e 26/11 18:22.
- [ ] Dado esse mesmo veículo com valor da permanência R$ 10,00, então a tela mostra R$ 10,00, R$ 5,00 pagos e R$ 5,00 a cobrar agora, com o valor a cobrar em destaque.
- [ ] Dado um valor a cobrar maior que zero, então forma de pagamento, valor recebido e troco funcionam sobre o valor a cobrar.
- [ ] Dado um valor a cobrar zero com pagamento antecipado, então a tela diz que não há nada a cobrar e a saída pode ser confirmada sem escolher forma de pagamento.
- [ ] Dado que o valor a cobrar mudou desde a última exibição (por exemplo, o veículo passou para a próxima faixa), quando o operador confirma, então o novo valor é mostrado e nada é registrado até nova confirmação.
- [ ] Dado um veículo sem pagamento antecipado, então a tela de saída é idêntica à de hoje.
- [ ] Dado uma forma de pagamento antecipada desconhecida, então a tela mostra um texto neutro (por exemplo, "Outra forma") e continua utilizável.
- [ ] Dado leitor de tela ou navegação por teclado, então o bloco e o valor a cobrar são lidos na ordem correta (WCAG 2.2 AA), em celular e desktop.

## Métricas de sucesso

- Redução das dúvidas e disputas na saída sobre valor cobrado a menos que a tabela (acompanhar relatos do suporte).
- Zero cobranças em duplicidade do valor já pago antecipadamente.
- Tempo médio de atendimento na saída de veículos pagos antecipadamente igual ou menor ao de veículos sem pagamento antecipado.

## Pontos em aberto

- **Significado dos campos:** confirmar com o back que o valor a cobrar já desconta o pago antecipado, e quais códigos de forma de pagamento existem (o código 2 foi assumido como Pix).
- **Valor a cobrar zero:** hoje o fluxo exige forma de pagamento mesmo com valor zero? Confirmar o comportamento desejado e se o back aceita registrar a saída sem forma de pagamento.
- **Pago a mais:** o que fazer se o cliente pagou antecipadamente mais do que a permanência passou a valer (por exemplo, valor mudou para baixo)? Assumido: não há devolução nesta versão, e a tela mostra valor a cobrar zero.
- **Recibo:** definir se o recibo impresso/digital da saída deve mostrar o valor pago antecipadamente e a forma (RF8).
- **Mensalista, convênio e serviços:** confirmar como o pago antecipado se combina com o valor de serviços e com convênio, já que o valor a cobrar usa a mesma regra do comprovante.
- **Aviso de valor a mais por permanência:** quando o cliente passou do horário coberto pelo Pix, avaliar se vale indicar que o valor a cobrar é só a diferença.
