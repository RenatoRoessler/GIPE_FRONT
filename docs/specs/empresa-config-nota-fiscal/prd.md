# PRD: Configuração de nota fiscal na edição da empresa

## Problema
A configuração fiscal (como a empresa emite a nota de serviço) só pode ser feita no passo "Nota fiscal" do assistente de implantação, e ali só com 5 campos. Depois da implantação não há onde conferir ou corrigir, e o back guarda bem mais (inscrição municipal, códigos de tributação, NBS, alíquota do ISS, ISS retido, discriminação do serviço).

## Objetivo
Quem administra a empresa vê e altera a configuração de nota fiscal em **Minha empresa**, num grupo próprio "Nota fiscal", com todos os campos que o back aceita.

## Usuário-alvo
Administrador da empresa (a consulta e o `PUT` do back são só dele). Quem não tem permissão vê o aviso de acesso negado no grupo, sem os dados.

## Requisitos funcionais
- RF1: Em **Minha empresa** aparece o grupo **Nota fiscal**, junto de Dados da empresa, Funcionamento e Pagamentos. Não aparece no cadastro de empresa nova.
- RF2: O grupo começa fechado e só consulta o back ao ser aberto (a consulta usa serviços externos e pode demorar), com estado de carregando e erro com "Tentar novamente".
- RF3: Mostra o CNPJ e a razão social que o back usa na nota, somente leitura ("vêm do cadastro da empresa"). Se há certificado A1, mostra que foi enviado e até quando vale.
- RF4: Campos editáveis: **Onde emite** (Emissor Nacional ou Portal da prefeitura), **Ambiente** (Produção ou Produção restrita/testes), **Regime tributário**, **Município (código IBGE, 7 dígitos)**, **Código de tributação nacional (6 dígitos)**, **Código de tributação municipal (até 3 dígitos)**, **Código NBS (9 dígitos)**, **Inscrição municipal (até 20)**, **Alíquota do ISS (0 a 100%, 2 casas)**, **ISS retido** e **Discriminação padrão do serviço (até 1000 caracteres)**.
- RF5: O modo de emissão é Assistido (a nota é emitida no portal e registrada no Murel). O Automático aparece como "Em breve" (exige o certificado A1, que ainda não se envia por aqui). Se a empresa já estiver no Automático, o grupo mantém esse valor, a série e a emissão automática, sem permitir alterar.
- RF6: Campos que o back sugeriu (CNPJ e CEP) aparecem marcados "Sugerido: confira com seu contador".
- RF7: Validação no campo antes de enviar (formatos acima); no padrão Municipal o modo é sempre Assistido.
- RF8: O grupo tem o seu próprio **Salvar** e **Descartar**, independentes do Salvar dos dados da empresa; avisa quando salva e quando há alterações não salvas. O envio leva todos os campos (o `PUT` grava tudo), incluindo os que a tela não edita.
- RF9: Erros do back aparecem no grupo, com os dados preservados.

## Fora de escopo
- Envio do certificado A1 e emissão automática.
- Listar ou emitir notas (tela Notas Fiscais).
- Mudar o passo de implantação.

## Critérios de aceite
- [ ] O grupo Nota fiscal aparece em Minha empresa e não aparece em Nova empresa.
- [ ] Fechado, não consulta o back; ao abrir, mostra carregando e depois os dados.
- [ ] Empresa sem configuração mostra os padrões e as sugestões marcadas.
- [ ] Alterar e salvar envia o `PUT` completo e mostra o aviso de sucesso; descartar volta ao que está salvo.
- [ ] Códigos fora do formato são recusados no campo e nada é enviado.
- [ ] 403 mostra o aviso de permissão; erro mostra mensagem com nova tentativa.
- [ ] Funciona no celular e no computador, nos dois temas e por teclado.
