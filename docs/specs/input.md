implementar recebimento antecipado
![alt text](<WhatsApp Image 2026-12-21 at 17.16.39.jpeg>) adicionar o botão Receber Antecipado nessa tela

deve abrir [text](<../../../../Users/renat/Downloads/Cobrar antecipado - 3 versões.pdf>) a versão 1

o endpoint para carregar os valores é o GET patio/{idPatio}/tabela-preco

e o realizar o pagametno é o POST /api/v1/patio/{idPatio}/pagamento-antecipado
Authorization: Bearer {token}
Content-Type: application/json

{
"valor": 20.00,
"formaPagamento": 1
}
