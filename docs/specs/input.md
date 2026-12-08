ontem te passei informação errada, foi mals.
Nessa tela ai do Onboarding para Nota Fiscal, é preciso chamar sim o nota-fiscal/configuracao [GET]

O motivo:
Na etapa de Nota Fiscal do onboarding, a gente usa a rota nota-fiscal/configuracao: o GET para montar a tela e o PUT para salvar. Só o Administrador tem acesso, então para os outros perfis é melhor esconder a etapa.

Ao abrir a tela, chame o GET. Ele não grava nada, só devolve a configuração da empresa. Se vier configurada: false, a empresa ainda não salvou nada e os campos são sugestões que a API montou pelo CNPJ e pelo CEP. Como ela consulta serviços externos, pode levar alguns segundos, então deixe um carregando. Se vier configurada: true, é o que já está salvo, e dá para marcar a opção pelo padraoNfse.

O usuário escolhe como emite a nota: pelo Emissor Nacional (padraoNfse 1) ou pelo portal da prefeitura (padraoNfse 2). Nos dois casos, o modoEmissao é 2. A emissão automática ainda não está disponível. Se ele quiser configurar depois, é só não chamar o PUT.

O regime tributário às vezes precisa ser perguntado. Nem sempre a API consegue descobrir pelo CNPJ. Se o regimeTributario vier null no GET, mostre a pergunta como obrigatória: 1 Não optante do Simples, 2 MEI, 3 ME/EPP do Simples. O mesmo vale para o codigoMunicipioIbge. Se vierem preenchidos, não precisa perguntar. Sem essa informação, o PUT pode devolver erro 400.

Para salvar, chame o PUT com a opção escolhida e os demais campos editáveis que vieram do GET. O PUT regrava a configuração, então o que não for enviado pode ser apagado ou voltar ao padrão. A exceção é o ambiente: no primeiro cadastro, mande sempre 1 (Produção), porque o GET traz 2, que é o de testes.

PUT /api/v1/nota-fiscal/configuracao

Primeiro cadastro, Emissor Nacional:

{
"padraoNfse": 1,
"modoEmissao": 2,
"ambiente": 1,
"regimeTributario": 3,
"codigoMunicipioIbge": "3550308"
}

Primeiro cadastro, portal da prefeitura: o mesmo body, com "padraoNfse": 2
