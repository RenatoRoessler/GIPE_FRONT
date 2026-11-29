isso aqui é possível?
Ticket Digital: abrir o recibo sozinho quando o operador der baixa

Hoje o cliente fica no comprovante mesmo depois de o veículo sair. A ideia é a tela perceber a saída e abrir o recibo sem ele ler outro QR Code.

Endpoint (público, sem login)
GET /api/v1/patio/comprovante/cliente/situacao?token={token do comprovante}

Resposta:

situacao: 1: o veículo continua no pátio, a tela fica como está.
situacao: 2 com tokenRecibo: abrir a tela do recibo com esse token, a mesma do QR Code do recibo. Usar location.replace (ou router.replace), para o "voltar" do celular não retornar ao comprovante.
situacao: 2 com tokenRecibo: null: a saída não teve valor (tolerância, mensalista ou convênio). Não existe recibo: mostrar "Saída registrada às {dataHoraSaida}".
404: parar de consultar.
429: limite de consultas atingido. Ignorar e tentar na próxima rodada.

Quando consultar

Logo ao abrir a tela e, depois disso, de tempos em tempos:
a cada 5 s nos primeiros 2 minutos;
a cada 15 s até 5 minutos;
a cada 30 s depois disso.
Parar quando a aba ficar oculta (visibilitychange). Ao voltar, consultar na hora e recomeçar no ritmo de 5 s.
Parar depois de 10 minutos sem nenhuma interação. Voltar ao ritmo de 5 s quando o cliente tocar ou rolar a tela.
Voltar ao ritmo de 5 s quando o PIX antecipado for confirmado (pagamentoDigital.status = 2), porque nesse caso a saída está perto.
Se o GET patio/comprovante/cliente responder 404, chamar situacao uma vez antes de mostrar erro. O veículo pode já ter saído, e aí a tela abre direto o recibo.
Ao sair da tela, limpar o timer, para não ficar consultando em segundo plano.
