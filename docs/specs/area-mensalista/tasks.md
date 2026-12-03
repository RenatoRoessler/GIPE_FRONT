# Tasks: Área do Mensalista

Referências: [prd.md](prd.md), [design.md](design.md), [techspec.md](techspec.md)

Toda task inclui os testes do que cria e termina com `npm run lint` e os testes passando.
Mapeadores ficam provisórios até haver respostas reais da API (mensalista de teste).

## Base

- [x] T1 — Tipos, esquemas e token de tema
  - Arquivos: `src/types/areaMensalista.ts`, `src/lib/schemas/areaMensalista.ts`, `src/styles/theme.ts` (`layout.appClienteWidth`)
  - Pronto quando: login, documento (CPF e CNPJ alfanumérico) e senhas (mínimo 8) validados em teste.

- [x] T2 — Sessão do mensalista e cliente HTTP próprio
  - Arquivos: `src/lib/mensalistaSessao.ts`, `src/lib/api/clientMensalista.ts`
  - Pronto quando: testes cobrem 401 com renovação, chamadas simultâneas renovando uma só vez, uso entre abas, falha limpando a sessão, e nenhum uso de `gipe_token`.

- [x] T3 — Serviços de acesso
  - Arquivos: `src/lib/api/services/areaMensalistaAcesso.ts`
  - Pronto quando: login, criar senha, esqueci, redefinir, trocar, sair, dados do link e `eu` testados.

- [x] T4 — Serviços e mapeadores de dados
  - Arquivos: `src/lib/api/services/areaMensalista.ts`, `areaMensalista.mapper.ts`
  - Pronto quando: pátio, utilização, contratos, detalhe, texto, cobranças e PIX mapeados e testados.

- [x] T5 — Rotas base, providers, guarda e proxy
  - Arquivos: `src/app/mensalista/layout.tsx`, `src/app/mensalista/(autenticado)/layout.tsx`, `src/proxy.ts`, `proxy.test.ts`
  - Pronto quando: `/mensalista` abre sem token interno, `/mensalistas` continua protegida e rota autenticada sem sessão vai ao login do mensalista.

- [x] T6 — `AppShell`, `NavCliente` e `ListaDados`
  - Arquivos: `src/components/area-mensalista/`
  - Pronto quando: 5 abas com `aria-current` e contador; sem rolagem horizontal em 360px.

## Acesso

- [x] T7 — Login e Esqueci a senha
  - Arquivos: `src/app/mensalista/login`, `esqueci-senha`, componentes
  - Pronto quando: PF/PJ, "manter conectado", erro genérico, bloqueio e confirmação neutra funcionam.

- [x] T8 — Criar e redefinir senha pelo link
  - Arquivos: `src/app/mensalista/criar-senha`, `redefinir-senha`, componentes
  - Pronto quando: link válido, usado e vencido têm tela própria; resposta `authenticated: false` é tratada.

- [x] T9 — Aceite do contrato leva ao app
  - Arquivos: `src/lib/api/services/contrato.ts`, `src/types/contrato.ts`, `src/components/contrato/ConfirmacaoAceite*`
  - Pronto quando: sem conta, oferece "Criar senha"; com conta, "Entrar no app"; testes atuais seguem passando.

## Telas

- [x] T10 — Início e `TicketPatio`
  - Pronto quando: tickets com QR igual ao do Ticket Digital, avulso e próxima faixa, aviso de cobranças, vazio e atualização de 30 s.

- [x] T11 — Contratos e `CartaoContrato`
  - Pronto quando: agrupados por estacionamento, com situação vinda do backend e botão de pagar só quando disponível.

- [x] T12 — Detalhe, comprovante e contrato aceito
  - Pronto quando: as três rotas funcionam; saída registrada é informada no comprovante.

- [x] T13 — Utilização e `LinhaPassagem`
  - Pronto quando: 3 períodos, totais, dias, no pátio, avulso e aviso de lista limitada.

- [x] T14 — Pagamentos e `CartaoCobranca`
  - Pronto quando: em aberto, histórico, data de abertura e contador na navegação.

- [x] T15 — PIX e confirmação
  - Pronto quando: gerar, copiar, consultar a cada 4 s e tratar pago, expirado, cancelado e pago depois da baixa.

- [x] T16 — Conta, trocar senha e sair
  - Pronto quando: dados mascarados, troca com Toast e saída com confirmação limpando sessão e cache.

## Gestão

- [x] T17 — Enviar acesso e aviso de documento em uso
  - Arquivos: `src/lib/api/services/mensalista.ts`, `MensalistaFichaModal`, `MensalistaModal`
  - Pronto quando: envio só com contrato aceito e e-mail mascarado exibido; aviso aparece para documento já usado.

## Fechamento

- [ ] T18 — Verificação
  - Pronto quando: `npm run lint`, testes e `npm run build` passam; telas conferidas no navegador em 360px e desktop contra o protótipo; respostas reais conferidas com os mapeadores (ou registrado que não foi possível).

## Situação em 03/12/2026
- T1 a T17: concluídas, com testes. Respostas da API são simuladas nos testes.
- Ajustes pedidos depois: layout web a partir de `md`; selo de Pagamentos conta só as cobranças para pagar agora.
- T18 (aberta): lint e build passam; 494 de 498 arquivos de teste passam. As 4 falhas já existem no último commit (foco em `PlateField.styles.ts`; 403 em Caixa, Minha empresa e Usuários). As 12 telas medem 360px sem rolagem horizontal. Falta conferir respostas reais da API (sem mensalista de teste) e revisar visualmente cada tela contra o protótipo.
- Endereços dos e-mails de criar e redefinir senha seguem [A CONFIRMAR].
