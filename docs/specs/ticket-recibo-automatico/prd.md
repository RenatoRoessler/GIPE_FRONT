# PRD: Recibo Automático no Ticket Digital

## Problema
Hoje, depois que o operador dá baixa na saída, o cliente continua olhando o comprovante (ticket digital) no celular, como se o veículo ainda estivesse no pátio. Para ver o recibo ele precisa ler outro QR Code. O comprovante não percebe que a saída aconteceu.

## Objetivo
Quando o operador registrar a saída do veículo, o comprovante aberto no celular do cliente percebe isso sozinho e leva o cliente ao recibo, sem leitura de novo QR Code. Se a saída não tiver valor (e portanto não houver recibo), o comprovante informa o horário em que a saída foi registrada.

## Usuário-alvo
Cliente do estacionamento, com o comprovante público aberto no celular (sem login), que acabou de pagar ou de ser liberado na saída. O operador de portaria é beneficiado indiretamente: não precisa mostrar QR do recibo nem explicar o que fazer.

## Requisitos funcionais
- RF1: Ao abrir o comprovante, e depois periodicamente, a tela verifica se o veículo já saiu.
- RF2: Enquanto o veículo continuar no pátio, a tela fica como está, sem mudança visível.
- RF3: Se a saída foi registrada e existe recibo, a tela abre o recibo daquele ticket (o mesmo aberto pelo QR Code do recibo). O botão "voltar" do celular não deve retornar ao comprovante.
- RF4: Se a saída foi registrada sem valor (tolerância, mensalista ou convênio) e portanto sem recibo, a tela mostra "Saída registrada às {data/hora da saída}", sem erro.
- RF5: Ritmo de verificação: imediatamente ao abrir; a cada 5 s nos primeiros 2 minutos; a cada 15 s até 5 minutos; a cada 30 s depois disso.
- RF6: Economia de consultas:
  - Com a aba oculta, as verificações param; ao voltar, verifica na hora e recomeça no ritmo de 5 s.
  - Após 10 minutos sem nenhuma interação (toque ou rolagem), as verificações param; ao próximo toque ou rolagem, voltam ao ritmo de 5 s.
  - Quando o Pix antecipado for confirmado, volta ao ritmo de 5 s, pois a saída está próxima.
  - Ao sair da tela, nenhuma verificação continua em segundo plano.
- RF7: Se o ticket não for encontrado, as verificações param de vez, sem mostrar erro ao cliente por causa delas.
- RF8: Se o servidor avisar que o limite de consultas foi atingido, a tela ignora o aviso (sem mensagem) e tenta de novo na próxima rodada.
- RF9: Se o carregamento do comprovante falhar por ticket não encontrado, a tela verifica uma vez a situação da saída antes de mostrar erro: o veículo pode já ter saído, e então o cliente cai direto no recibo (ou na mensagem de saída sem valor).

## Fora de escopo
- Notificações push, SMS ou WhatsApp avisando da saída.
- Mudar o conteúdo ou o layout do recibo (já existe em `recibo-publico`).
- Mudar o fluxo de pagamento por Pix do comprovante (apenas reage à sua confirmação).
- Verificações com o aplicativo fechado ou com a aba em segundo plano.
- Contador ou indicador visual de "verificando" para o cliente.

## Critérios de aceite
- [ ] Com o veículo no pátio, a tela não muda e o cliente não percebe nada.
- [ ] Ao dar baixa com valor, em até um ciclo de verificação o cliente é levado ao recibo daquele ticket sem tocar em nada.
- [ ] Após ir ao recibo, o botão "voltar" do celular não leva de volta ao comprovante.
- [ ] Ao dar baixa sem valor (tolerância, mensalista, convênio), a tela mostra "Saída registrada às {horário}" e não tenta abrir recibo.
- [ ] Ao abrir a tela de um ticket cujo veículo já saiu, o cliente chega direto ao recibo (ou à mensagem de saída sem valor), sem ver erro.
- [ ] O ritmo de verificação segue 5 s / 15 s / 30 s conforme o tempo desde a abertura, e reinicia em 5 s nos eventos de retomada (voltar à aba, interação após inatividade, Pix confirmado).
- [ ] Com a aba oculta ou após 10 min sem interação, não há verificações; elas retornam conforme RF6.
- [ ] Ao fechar ou sair da tela, não restam verificações em andamento.
- [ ] Ticket não encontrado interrompe as verificações; limite de consultas atingido é ignorado e a verificação segue na rodada seguinte, sem mensagem ao cliente.

## Métricas de sucesso
- Clientes que chegam ao recibo sem ler um segundo QR Code: 100% dos que mantêm o comprovante aberto até a saída.
- Tempo entre a baixa do operador e a abertura do recibo no celular: até 5 s com o cliente ativo na tela.
- Volume de consultas por ticket dentro do limite do servidor (sem aumento relevante de respostas de "limite atingido").

## Pontos em aberto
- Texto exato e visual da mensagem "Saída registrada às …" (tratar na etapa de design).
- Formato do horário exibido (data e hora ou só hora) e fuso: confirmar com o produto.
- Confirmar com o back o limite de consultas por IP, para validar se o ritmo de 5 s é seguro com vários clientes na mesma rede (ex.: Wi-Fi do estacionamento).
