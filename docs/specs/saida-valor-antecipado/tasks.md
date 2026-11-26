# Tasks: Valor pago antecipado na saída de veículos

Referências: ./prd.md, ./design.md, ./techspec.md

Observação: os campos novos da consulta de saída vêm de um único exemplo do back (`docs/specs/input.md`); a T1 confirma a interpretação, mas T2 em diante podem avançar com a interpretação do Tech Spec. Não copiar o token de acesso de `input.md` para código, testes ou mocks.

- [ ] T1 — Confirmar com o back o significado dos campos do pagamento antecipado (PENDENTE: T2 a T11 foram feitas com a interpretação do Tech Spec: `valor = valorCalculado − valorAntecipado`, forma 2 = Pix. Se algo divergir, ajustar só `saida.ts` e os tipos.)
  - Arquivos: `docs/specs/saida-valor-antecipado/techspec.md` (atualizar os trechos `[A CONFIRMAR]`)
  - Pronto quando: estão anotados (a) se `valor` já é `valorCalculado − valorAntecipado`, (b) os códigos possíveis de `formaPagamentoAntecipado` (2 = Pix), (c) se `valorCalculado` inclui os serviços, (d) o que vem em `valor` quando o antecipado cobre tudo ou passa do devido (zero ou negativo), (e) se mensalista pode ter antecipado.

- [x] T2 — Tipos dos campos de pagamento antecipado na consulta de saída
  - Arquivos: `src/types/saida.ts`
  - Pronto quando: `SaidaConsulta` tem `valorCalculado`, `valorPermanencia`, `valorServicos`, `valorAntecipado`, `formaPagamentoAntecipado` e `dataHoraAntecipado` como opcionais (`number | string | null`, conforme o Tech Spec); `npx tsc --noEmit` passa sem alterar os demais usos de `SaidaConsulta`.

- [x] T3 — Regras puras: `pagoAntecipado` e `getFormaAntecipadaLabel`
  - Arquivos: `src/components/veiculos/saida.ts`, `src/components/veiculos/saida.test.ts`
  - Pronto quando: `pagoAntecipado(consulta)` devolve `{ valor, forma, dataHora }` só quando não é mensalista e o antecipado em centavos é maior que zero (zero, nulo, ausente, NaN e mensalista devolvem `null`); `getFormaAntecipadaLabel` devolve o nome para códigos conhecidos e "Outra forma" para nulo ou código desconhecido; testes cobrem cada caso e `valorACobrar`/`semCobranca` seguem inalterados.

- [x] T4 — Regra pura: `contaDoValor`
  - Arquivos: `src/components/veiculos/saida.ts`, `src/components/veiculos/saida.test.ts`
  - Pronto quando: `contaDoValor(consulta)` devolve as linhas "Permanência" (ou "Permanência" e "Serviços" quando `valorServicos > 0` e `valorPermanencia` existe) e "Pago antecipado", usando `valorCalculado` ou, sem ele, `valor + valorAntecipado` como total; devolve `null` quando `total − antecipado` não é igual ao `valor` em centavos ou não há antecipado; testes cobrem com e sem serviços, sem `valorCalculado`, soma que não fecha e sem antecipado.

- [x] T5 — Estilos do bloco e da conta
  - Arquivos: `src/components/veiculos/ResumoSaida/ResumoSaida.styles.ts`
  - Pronto quando: existem `PagoAntecipadoCard` (fundo `successSoft`, raio `md`, ícone em `success`) e `ContaLinhas` (linhas rótulo/valor com `tabular-nums` e tracejado `border`), só com tokens do tema (nenhuma cor, raio ou espaçamento solto); `npm run lint` passa.

- [x] T6 — Componente `PagoAntecipado`
  - Arquivos: `src/components/veiculos/ResumoSaida/PagoAntecipado.tsx`, `src/components/veiculos/ResumoSaida/PagoAntecipado.test.tsx`
  - Pronto quando: renderiza um `role="group"` "Pagamento antecipado" com check, "Pago antecipadamente", valor em reais, nome da forma e data e hora (`formatDateTime`); sem data omite essa linha, sem mostrar "null"; forma desconhecida mostra "Outra forma"; o texto é lido de forma corrida por leitor de tela; testes cobrem os três casos.

- [x] T7 — Componente `ContaDoValor`
  - Arquivos: `src/components/veiculos/ResumoSaida/ContaDoValor.tsx`, `src/components/veiculos/ResumoSaida/ContaDoValor.test.tsx`
  - Pronto quando: renderiza as linhas recebidas numa lista de definição, com o valor do antecipado precedido de sinal de menos visual e "menos" para leitores de tela (`VisuallyHidden`); testes cobrem uma e duas linhas de devido e o texto acessível.

- [x] T8 — Integrar bloco e conta no `ResumoSaida`
  - Arquivos: `src/components/veiculos/ResumoSaida/ResumoSaida.tsx`, `src/components/veiculos/ResumoSaida/ResumoSaida.test.tsx`
  - Pronto quando: com antecipado, o bloco aparece entre "Entrada/Permanência" e o painel de valor, o painel mostra a conta (quando `contaDoValor` não é nulo) e o rótulo vira "Valor a cobrar agora"; valor a cobrar zero continua mostrando "Nada a cobrar"; o `Notice` e o valor antigo riscado seguem funcionando; sem antecipado, a saída é idêntica à atual (os testes existentes continuam passando); testes cobrem parcial, totalmente pago, conta omitida, valor alterado e sem antecipado.

- [x] T9 — Anúncio da fase e dica de saída sem cobrança no modal
  - Arquivos: `src/components/veiculos/SaidaVeiculoModal/SaidaVeiculoModal.tsx`, `src/components/veiculos/SaidaVeiculoModal/SaidaVeiculoModal.test.tsx`
  - Pronto quando: com antecipado, o anúncio da fase acrescenta "Parte do valor já foi paga antecipadamente."; com antecipado e valor a cobrar zero, a dica da coluna de pagamento diz "Pago antecipadamente por <forma>. Nada a cobrar nesta saída."; sem antecipado os textos são os atuais; testes do modal cobrem os dois casos e que confirmar com valor zero registra valor 0 e forma Dinheiro sem exigir forma nem valor recebido, e que confirmar com valor parcial exige forma e calcula o troco sobre o valor a cobrar.

- [x] T10 — Dados do recibo com pagamento antecipado
  - Arquivos: `src/components/veiculos/ReciboSaidaStep/ReciboSaidaStep.tsx`, `src/components/veiculos/ReciboSaidaStep/ReciboConteudo.tsx`
  - Pronto quando: `ReciboData` tem `antecipado?` e `totalPermanencia?` opcionais, preenchidos a partir da consulta (`pagoAntecipado` e `contaDoValor`) em `ReciboSaidaStep`; sem antecipado os campos ficam ausentes e a tela compila sem mudar o resto; `npx tsc --noEmit` passa.

- [x] T11 — Linhas do recibo com pagamento antecipado
  - Arquivos: `src/components/veiculos/ReciboSaidaStep/ReciboConteudo.tsx`, `src/components/veiculos/ReciboSaidaStep/ReciboConteudo.test.tsx`, `src/components/veiculos/ReciboSaidaStep/ReciboSaidaStep.test.tsx`
  - Pronto quando: com `antecipado`, o recibo mostra "Total da permanência" (quando existir), "Pago antecipadamente" com forma, valor e data, "Pagamento na saída" e o total final com o rótulo "Pago na saída"; totalmente pago mostra "Sem cobrança" na saída e "Pago na saída R$ 0,00"; sem antecipado o recibo é idêntico ao de hoje; também aparece no `#recibo-print-root`; mensalista não muda; testes cobrem cada caso.

- [ ] T12 — Verificação final e ajuste de documentação (PARCIAL: lint sem erros, `tsc` e `npm run build` passam, testes da feature passam; a suíte completa só falha em 4 testes que já falham no HEAD (403 de CaixaPage, MinhaEmpresa e UsuariosList, e `tokens.test.ts`). FALTA: conferir no navegador com a API real, no celular e no desktop, nos dois temas, com Pix parcial, total e sem antecipado.)
  - Arquivos: `docs/specs/saida-valor-antecipado/` (marcar tasks), código afetado
  - Pronto quando: `npm run lint`, os testes e `npm run build` passam (falhas pré-existentes da suíte completa, se houver, ficam registradas); a tela foi conferida no navegador com a API real, no celular e no desktop, nos temas claro e escuro, com um veículo com Pix antecipado (parcial e total) e um sem; os pontos em aberto do PRD estão resolvidos ou registrados, incluindo nota fiscal e recibo público.
