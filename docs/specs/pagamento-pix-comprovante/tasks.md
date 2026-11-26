# Tasks: Pagamento via Pix no comprovante do cliente

Referências: ./prd.md, ./design.md, ./techspec.md

Observação: T1 a T3 dependem do contrato do back (`[A CONFIRMAR]` no Tech Spec). Se os nomes dos campos mudarem, só o mapper (T3) e os tipos (T2) são ajustados. Não usar o token de `docs/specs/input.md` em código, testes ou mocks; usar tokens fictícios (ex.: `AB12CD34`).

- [ ] T1 — Confirmar com o back o contrato do pagamento Pix (PARCIAL: a resposta do POST foi confirmada com uma resposta real: `pixCopiaCola`, `pixExpiracao`, `cobreAte`, `valor`, `status`, `pagamentoDigitalId`. FALTA conferir o bloco `pagamentoDigital` do GET (principalmente `status` 2, `pagoEm`, `idPix`). Antes: o Swagger em localhost:5000 não estava acessível; T2 a T15 foram feitas com o contrato provisório do Tech Spec. Nomes aceitos hoje: bloco `pagamentoDigital` com `disponivel`, `status`, `valor`, `cobreAte`, `pagoEm`, `idPix`; resposta do POST com `status`, `valor`, `cobreAte`, `copiaECola` (ou `pixCopiaECola`, `copiaCola`, `brCode`, `payload`, `qrCode`) e `expiraEm` (ou `validoAte`, `expiracao`, `dataHoraExpiracao`), `idPix`. Ajustar só `pagamentoPix.mapper.ts` e `types/veiculo.ts`.)
  - Arquivos: `docs/specs/pagamento-pix-comprovante/techspec.md` (atualizar os trechos `[A CONFIRMAR]`)
  - Pronto quando: estão fechados e anotados os nomes dos campos do bloco `pagamentoDigital` e da resposta do POST (copia e cola, validade, `cobreAte`, `pagoEm`, id do Pix), o formato da validade, como o back distingue "Pix indisponível" de erro técnico, e se a origem do front tem CORS liberado no POST.

- [x] T2 — Tokens de tema do cartão escuro
  - Arquivos: `src/styles/theme.ts`, `src/styles/theme.test.ts`
  - Pronto quando: `surfaceInverse`, `onSurfaceInverse` e `onSurfaceInverseMuted` existem em `ThemeColors` e nos temas claro e escuro, com valores de `design.md` seção 3; o teste cobre os três tokens e o contraste mínimo de 4,5:1 do texto sobre o fundo; `npm run lint` e o teste passam.

- [x] T3 — Tipos do pagamento digital
  - Arquivos: `src/types/veiculo.ts`
  - Pronto quando: `PagamentoDigitalStatus`, `PagamentoDigital` e `PagamentoPixPedido` existem e `ComprovanteCliente` tem o campo opcional `pagamentoDigital`; o projeto compila sem alterar os demais consumidores de `ComprovanteCliente`.

- [x] T4 — Mapper do pagamento Pix
  - Arquivos: `src/lib/api/services/pagamentoPix.mapper.ts`, `src/lib/api/services/pagamentoPix.mapper.test.ts`
  - Pronto quando: `fromPagamentoDigital` e `fromPagamentoPixPedido` convertem a resposta bruta nos tipos de T3 (valores em reais, datas como texto, campos ausentes como `null`/`undefined`), usando `mapperUtils`; testes cobrem resposta completa, sem pedido, `cobreAte` nulo e campos faltando.

- [x] T5 — Serviço de API do pagamento
  - Arquivos: `src/lib/api/services/patio.ts`, `src/lib/api/services/patio.test.ts`
  - Pronto quando: `solicitarPagamentoPix(token)` faz `POST /Patio/comprovante/cliente/pagamento` com `{ token }` e devolve o pedido mapeado; `not_found` e `validation` viram erro de "não encontrado"/indisponível conforme T1, e `rate_limited`, `server` e `network` sobem como `ApiError`; `consultarComprovante` aplica o mapper quando `pagamentoDigital` vem e não altera respostas sem o campo; testes cobrem sucesso, 404, 429 e resposta sem o bloco.

- [x] T6 — Lógica pura de tempo, estado e intervalos
  - Arquivos: `src/components/veiculos/ComprovantePublico/pagamentoPix.ts`, `src/components/veiculos/ComprovantePublico/pagamentoPix.test.ts`
  - Pronto quando: existem `diferencaRelogio`, `segundosRestantes`, `estadoDoCodigo` (`valido`, `expirando` até 60 s, `expirado`), `minutosAteLimite`, `telaInicial` e `intervaloDeConsultaMs` (4 s na tela Pix, 10 s com Pix pendente em outra tela, sem consulta sem pendência, 15 s após `rate_limited`); testes cobrem relógio do aparelho adiantado e atrasado, datas de 6 e 7 casas decimais, `cobreAte` nulo e todos os intervalos.

- [x] T7 — `QrCode` com destaque e nível de correção
  - Arquivos: `src/components/ui/QrCode/QrCode.tsx`, `src/components/ui/QrCode/QrCode.styles.ts`, `src/components/ui/QrCode/` (teste)
  - Pronto quando: a prop `destaque` aplica contorno `colors.success` no quadro e a prop `level` troca a correção de erro, mantendo `"M"` como padrão; os usos atuais do `QrCode` não mudam; teste cobre os dois novos comportamentos.

- [x] T8 — Hook `useAgoraServidor`
  - Arquivos: `src/components/veiculos/ComprovantePublico/useAgoraServidor.ts`, `src/components/veiculos/ComprovantePublico/useAgoraServidor.test.tsx`
  - Pronto quando: devolve o "agora do servidor" corrigido por `dataHoraConsulta`, atualizado no intervalo pedido (1 s ou 30 s), e volta ao valor correto depois de a aba ficar em segundo plano (calculado por hora absoluta); teste com timers falsos.

- [x] T9 — Hook `usePagamentoPix`
  - Arquivos: `src/components/veiculos/ComprovantePublico/usePagamentoPix.ts`, `src/components/veiculos/ComprovantePublico/usePagamentoPix.test.tsx`
  - Pronto quando: gerencia a mutation `solicitarPagamentoPix`, o pedido atual em estado local (fora do cache), `tela` (`ticket`, `pix`, `pago`) e `irPara`; `gerarPix()` vai para a tela Pix e pode ser chamado de novo (novo código, recuperação); `status === 2` no comprovante leva sozinho a `pago`; a troca de tela rola ao topo e mantém `popstate` para voltar da tela Pix ao ticket; testes cobrem geração, erro, reabertura com Pix pendente, reabertura já paga e voltar do navegador.

- [x] T10 — Estilos das telas de pagamento
  - Arquivos: `src/components/veiculos/ComprovantePublico/PagamentoPix.styles.ts`
  - Pronto quando: contém cartão escuro, chip Pix, barra de topo, bloco de valor, copia e cola, divisor, cartão de status com ponto pulsante, barra de progresso, recibo e aviso, só com tokens do tema (nenhuma cor, raio ou espaçamento solto) e respeitando `prefers-reduced-motion`; `npm run lint` passa.

- [x] T11 — `ContagemValidade`
  - Arquivos: `src/components/veiculos/ComprovantePublico/ContagemValidade.tsx`, `src/components/veiculos/ComprovantePublico/ContagemValidade.test.tsx`
  - Pronto quando: mostra `mm:ss` em mono com `tabular-nums`, troca para "Código expirado" ao zerar, usa `cautionSoft` nos últimos 60 s e anuncia por minuto numa região `aria-live` separada; testes cobrem os três estados.

- [x] T12 — `PagamentoPixCard` (bloco do ticket)
  - Arquivos: `src/components/veiculos/ComprovantePublico/PagamentoPixCard.tsx`, `src/components/veiculos/ComprovantePublico/PagamentoPixCard.test.tsx`
  - Pronto quando: mostra chip Pix, texto com valor e horário de liberação, omite a frase de diferença quando `cobreAte` é nulo, exibe botão "Pagar R$ X com Pix" que fica desabilitado e indica "Gerando Pix..." durante o pedido, mostra erro com `ErrorBanner` e o aviso de Pix indisponível; testes cobrem cada estado.

- [x] T13 — `PagamentoPixTela` (tela Pagar com Pix)
  - Arquivos: `src/components/veiculos/ComprovantePublico/PagamentoPixTela.tsx`, `src/components/veiculos/ComprovantePublico/PagamentoPixTela.test.tsx`
  - Pronto quando: mostra voltar (44px), empresa, valor, placa, horário de liberação, `ContagemValidade`, copia e cola, botão copiar, `QrCode` com o copia e cola e cartão `role="status"`; copiar confirma "Código copiado" por 2,5 s e, se a cópia falhar, seleciona o texto e orienta a copiar manualmente; ao expirar esmaece o código e o botão vira "Gerar novo código"; erro persistente de consulta mostra "Não conseguimos atualizar. Tentando de novo…"; testes cobrem cópia ok e com falha, expiração e novo código.

- [x] T14 — `PagamentoConfirmado` (tela Pago)
  - Arquivos: `src/components/veiculos/ComprovantePublico/PagamentoConfirmado.tsx`, `src/components/veiculos/ComprovantePublico/PagamentoConfirmado.test.tsx`
  - Pronto quando: mostra "Pago · saída liberada" com o horário limite, barra de tempo restante (`role="progressbar"`), QR de saída com selo "PAGO" e `destaque`, recibo (valor, forma Pix, pago em, placa, id do Pix), aviso de diferença e "Ver ticket"; sem `cobreAte` mostra "Saída liberada" sem barra nem aviso; depois do limite mostra o texto de passou do horário; "Baixar recibo" não aparece; testes cobrem os três casos.

- [x] T15 — Integrar na página `ComprovantePublico`
  - Arquivos: `src/components/veiculos/ComprovantePublico/ComprovantePublico.tsx`, `src/components/veiculos/ComprovantePublico/ComprovantePublico.test.tsx`
  - Pronto quando: a query `["comprovante", token]` usa `refetchInterval` por `intervaloDeConsultaMs`, `refetchIntervalInBackground: false` e consulta ao voltar à aba só com Pix pendente; `Comprovante` renderiza Ticket, Pix ou Pago conforme `usePagamentoPix`; o cartão escuro entra entre o cartão de dados e as ações só com `pagamentoDigital.disponivel`; ticket pago mostra o selo e não oferece pagar de novo; sem `pagamentoDigital` a página e as chamadas ficam idênticas às de hoje; foco vai ao título a cada troca de tela; testes cobrem RF-01, RF-03, RF-05, RF-06, RF-07, RF-08 e RF-09 do PRD com timers falsos.

- [ ] T16 — Verificação final e ajuste de documentação (PARCIAL: `npm run lint` sem erros, `npm run build` e `tsc` passam, testes da feature passam; a suíte completa tem 5 falhas que já existem no HEAD, sem relação com a feature. FALTA: conferir no navegador, com a API real, em 320px/celular/desktop e nos dois temas, contra `murel-comprovante-pix.html`.)
  - Arquivos: `docs/specs/pagamento-pix-comprovante/` (marcar tasks), código afetado
  - Pronto quando: `npm run lint`, os testes e `npm run build` passam; a página foi conferida no navegador em 320px, mobile e desktop, nos temas claro e escuro, comparando com `murel-comprovante-pix.html`; os pontos em aberto do PRD estão resolvidos ou registrados.
