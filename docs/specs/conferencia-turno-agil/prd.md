# PRD: Conferência Ágil de Turno e Fechamento

## Problema
Hoje, ao passar o turno ou fechar o caixa, o operador preenche um campo por forma de pagamento (Dinheiro, PIX, cartões etc.) sem ver o que o sistema espera, e o fundo de caixa aparece como um campo opcional no fim, com texto explicativo longo. Isso é lento, exige fazer contas de cabeça e deixa o operador sem saber se o que contou bate com o sistema antes de confirmar. O mesmo vale para quem recebe o turno: não há uma visão rápida do total que está assumindo.

## Objetivo
Passar o turno e fechar o caixa são operações rápidas, de poucos campos, em que o operador vê o valor esperado pelo sistema ao lado de cada campo e o total do turno antes de confirmar. As duas telas seguem o mesmo padrão.

## Usuário-alvo
- **Caixa e Manobrista**: assumem turno (recebendo do colega) e fecham o caixa, normalmente no celular, em pouco tempo e com a gaveta na mão.
- **Gerente e Administrador**: executam as mesmas operações quando necessário.

## Requisitos funcionais
- RF1: As telas "Assumir turno" e "Fechar caixa" compartilham a mesma estrutura de conferência, mudando apenas título, subtítulo e ação principal.
- RF2: O cabeçalho identifica o contexto da operação: no Assumir turno, de quem o turno está sendo recebido e o período do turno encerrado (início → agora); no Fechar caixa, o equivalente para o turno atual.
- RF3: A conferência tem três valores monetários, nesta ordem: **Fundo de caixa**, **Dinheiro recebido** e **Recebido maquininha (PIX + Cartão)**, mais **Observação** opcional.
- RF4: **Fundo de caixa** é o fundo que o operador conferiu na gaveta ao receber (ou ao fechar); o esperado é o fundo do turno encerrado.
- RF5: **Dinheiro recebido** é o dinheiro conferido, sem o fundo de caixa; o esperado é o dinheiro esperado do turno, também sem o fundo.
- RF6: **Recebido maquininha** é um único valor que representa a soma das formas eletrônicas (PIX e cartões); o esperado é a soma das formas eletrônicas esperadas no turno.
- RF7: Cada valor monetário mostra, logo abaixo do campo, o **esperado pelo sistema**, sempre visível, antes de o operador digitar.
- RF8: Campo vazio conta como zero, como hoje.
- RF9: O rodapé mostra, atualizado conforme o operador digita, o **Total do turno** (dinheiro + maquininha, sem fundo) em destaque e o **Total em caixa (com fundo)** como valor secundário, ao lado da ação de confirmar.
- RF10: A informação enviada à API continua por forma de pagamento: o valor agrupado da maquininha é distribuído entre as formas eletrônicas de modo que a soma seja a informada, e as diferenças por forma no resumo e no comprovante permanecem corretas (a regra de distribuição é definida no Tech Spec).
- RF11: Formas de pagamento além de dinheiro, PIX e cartões que a API devolver com movimento no turno (ex.: boleto, transferência) continuam sendo contabilizadas e não podem ser perdidas na conferência.
- RF12: Erros de validação e de API aparecem junto da tela, sem fechar a operação; a mensagem da API é mostrada como hoje.
- RF13: O resumo exibido após a conclusão (esperado, informado e diferença por forma), o comprovante em PDF e a atualização da tela do caixa continuam funcionando como hoje.

## Fora de escopo
- Mudança nas regras de negócio do caixa (retirada/sangria, abertura, cálculo de esperado pela API).
- Conferência às cegas (esperado oculto até digitar).
- Mudança no comprovante em PDF e no resumo pós-conclusão, além do necessário para refletir o agrupamento.
- Outras telas do caixa (movimentos, histórico, extrato).

## Critérios de aceite
- [ ] Assumir turno mostra, nesta ordem, Fundo de caixa, Dinheiro recebido, Recebido maquininha e Observação, cada valor com seu "Esperado pelo sistema" visível desde a abertura.
- [ ] Fechar caixa tem exatamente a mesma estrutura, com título, subtítulo e botão próprios.
- [ ] Os esperados exibidos correspondem aos valores devolvidos pela API para o turno (fundo, dinheiro sem fundo, soma de PIX e cartões).
- [ ] Ao digitar, o Total do turno e o Total em caixa (com fundo) atualizam na hora e batem com a soma dos campos.
- [ ] Confirmar envia à API a conferência por forma de pagamento, e o resumo pós-conclusão mostra informado e diferença corretos por forma.
- [ ] Nenhuma forma de pagamento com movimento no turno fica fora da conferência.
- [ ] Campo vazio é aceito como zero; valor inválido ou negativo mostra erro no campo.
- [ ] A tela cabe no celular sem rolagem horizontal, com o rodapé e o botão de confirmar sempre visíveis, e o teclado numérico abre nos campos de valor.
- [ ] Acessibilidade nível AA: rótulos associados, esperado e totais lidos por leitor de tela, contraste adequado.

## Métricas de sucesso
- Passar o turno e fechar o caixa levam menos tempo e menos toques do que hoje.
- Menos diferenças causadas por erro de digitação ou de forma de pagamento, por o operador ver o esperado e o total antes de confirmar.

## Decisões tomadas
- O esperado é sempre visível (conferência "aberta"), não às cegas.
- PIX e cartões são conferidos como um único valor ("maquininha"); dinheiro fica separado.
- "Fundo de caixa" é a conferência do fundo recebido/contado na gaveta, e substitui o campo atual de fundo do novo turno.
- A mudança vale para Assumir turno e Fechar caixa, com o mesmo padrão.

## Questões em aberto
- Como o fundo que **permanece** para o novo turno passa a ser definido (hoje é o campo opcional "fundo do novo turno"): assumir o fundo conferido, ou manter um campo à parte? Resolver no Tech Spec com base no contrato da API.
- Regra de distribuição do valor da maquininha entre as formas eletrônicas quando a soma informada difere da esperada (proporcional ao esperado, ou diferença alocada em uma forma).

Referência visual: `docs/specs/WhatsApp Image 2026-11-30 at 11.06.27.jpeg`
