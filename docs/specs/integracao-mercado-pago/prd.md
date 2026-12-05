# PRD: Integração com Mercado Pago (receber pagamento online)

## Problema
O cliente só consegue pagar por Pix ou cartão pelo ticket digital se o estacionamento tiver uma conta de recebimento conectada. Hoje não há onde fazer essa conexão no sistema, então o pagamento online fica indisponível.

## Objetivo
Pela tela de Configurações, o responsável pela empresa conecta a conta do Mercado Pago, e o dinheiro dos pagamentos online passa a cair direto nela.

## Usuário-alvo
Administrador do estacionamento (perfil que a API autoriza a consultar e conectar a conta de recebimento), no computador ou no celular.

## Requisitos funcionais
- RF1: A tela de Configurações tem a seção "Receber pagamento online", com o texto "O cliente paga Pix ou cartão pelo ticket digital e o dinheiro cai direto na sua conta. Escolha uma."
- RF2: A seção mostra o cartão "Mercado Pago", com a descrição "Pix e cartão pelo ticket · taxa conforme seu plano MP" e o botão "Conectar Mercado Pago", conforme o layout de referência.
- RF3: Ao tocar em "Conectar Mercado Pago", o usuário é levado à autorização do Mercado Pago.
- RF4: Ao voltar com a conta conectada, o sistema abre um popup de sucesso. Se a conexão não for concluída, informa o erro e permite tentar de novo.
- RF5: Com a conta conectada, o cartão mostra o estado "conectada" no lugar do botão de conectar.
- RF6: Conectar a conta liga o recebimento online da empresa, sem alterar as demais configurações.
- RF7: Enquanto o estado da conexão carrega, a seção indica o carregamento. Em caso de falha, mostra a mensagem e permite tentar novamente, sem impedir o uso do resto das Configurações.
- RF8: A seção só aparece para quem tem permissão sobre a conta de recebimento. A opção "Mercado Pago" só é oferecida quando o servidor a informa como disponível.
- RF9: Se a conta conectar mas o recebimento online não puder ser ligado, o usuário é avisado e pode tentar de novo.

- RF10: Com a conta conectada, é possível desconectá-la, mediante confirmação. Desconectar desliga o recebimento online, sem alterar as demais configurações.

## Fora de escopo
- PagBank: a integração com a API deles ainda não existe, então a opção não aparece nesta versão.
- Mudanças na forma como o cliente paga pelo ticket digital. O cartão cita Pix e cartão, mas esta feature só cuida da conexão da conta.
- Taxas, extrato ou conciliação dos recebimentos.

## Critérios de aceite
- [ ] A seção aparece em Configurações com os textos e o layout de referência, no celular e no desktop.
- [ ] "Conectar Mercado Pago" leva à autorização do Mercado Pago, e um duplo toque não inicia duas conexões.
- [ ] Depois de autorizar, aparece o popup de sucesso, o recebimento online fica ligado e a conta segue como conectada ao recarregar a página.
- [ ] Recarregar a página depois do popup não o abre de novo.
- [ ] Cancelar ou falhar na autorização mantém a conta desconectada e informa o usuário.
- [ ] Uma falha na consulta da conexão não bloqueia as outras configurações.
- [ ] Salvar as outras configurações não altera a conexão nem desliga o recebimento online.

## Métricas de sucesso
- Quantidade de empresas com conta conectada.
- Pagamentos online recebidos pelo ticket digital depois da conexão.

## Referências para o Tech Spec
- Layout: `docs/specs/Captura de tela 2026-12-05 152009.png`.
- Swagger, tag Recebimento (lido em 05/12/2026):
  - `GET /Recebimento/conexao`: `conectado`, `provedoresDisponiveis` e `dataExpiracao`; sem conexão, o resto vem nulo. Não há schema de resposta, então os nomes dos demais campos precisam ser conferidos numa resposta real.
  - `POST /Recebimento/conexao/{provedor}` (1 = Mercado Pago, 2 = PagBank): devolve `urlAutorizacao`, válida por 15 minutos.
  - Retorno: a API redireciona para o front (padrão: a URL raiz do front) com `?recebimento=conectado&provedor=1` ou `?recebimento=erro`.
- Perfil padrão das operações: Administrador (a permissão por módulo pode alterar).
- `PUT /Configuracao` grava todos os campos: ao ligar `recebimentoDigital`, preservar os demais, inclusive `gorjetaDigital`, que o front hoje não envia.

## Pontos a confirmar
- A URL de retorno configurada na API aponta para a raiz do front ou para Configurações?
