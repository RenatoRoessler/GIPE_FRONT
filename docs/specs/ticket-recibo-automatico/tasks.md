# Tasks: Recibo automático no ticket digital

Referências: ./prd.md, ./techspec.md, ./design.md

Pasta dos componentes: `src/components/veiculos/ComprovantePublico/`.

- [x] T1 — Tipo `SituacaoComprovante` e serviço `consultarSituacaoComprovante`
  - Arquivos: `src/types/veiculo.ts`, `src/lib/api/services/patio.ts`, `src/lib/api/services/patio.test.ts`
  - Pronto quando: o serviço chama `GET /Patio/comprovante/cliente/situacao?token=`, mapeia `situacao`, `tokenRecibo` e `dataHoraSaida`, trata situação desconhecida como 1, converte 404 e 400 em `ApiError("not_found")` e deixa 429 e demais erros subirem; testes cobrem esses casos.

- [x] T2 — Lógica pura do ritmo e do desfecho
  - Arquivos: `ComprovantePublico/situacaoSaida.ts`, `ComprovantePublico/situacaoSaida.test.ts`
  - Pronto quando: `intervaloDaSituacao` (limites de 2 e 5 min), `estaOcioso` (10 min), `desfechoDaSituacao` (pátio, recibo, sem valor, desconhecido, `tokenRecibo` fora de `^[A-Za-z0-9]{4,32}$` vira `null`) e `caminhoDoRecibo` existem e passam nos testes.

- [x] T3 — Hook `useSituacaoSaida` (laço de verificação)
  - Arquivos: `ComprovantePublico/useSituacaoSaida.ts`, `ComprovantePublico/useSituacaoSaida.test.tsx`
  - Pronto quando: com timers falsos, o hook consulta ao ativar e segue 5, 15 e 30 s; pausa com aba oculta e retoma consultando na hora a 5 s; para após 10 min sem interação e retoma ao toque ou rolagem; reinicia a 5 s quando `pixConfirmado` vira verdadeiro; ignora 429 e erro de rede; para de vez no 404 e no desfecho; ao desmontar não resta timer nem listener e resposta atrasada é descartada.

- [x] T4 — `liberarHistorico` no `usePagamentoPix`
  - Arquivos: `ComprovantePublico/usePagamentoPix.ts`, `ComprovantePublico/usePagamentoPix.test.tsx`
  - Pronto quando: o hook expõe `liberarHistorico(): Promise<void>`, que resolve na hora sem entrada de Pix no histórico e, com ela, faz `history.back()` e resolve no `popstate` ou em 500 ms; comportamento atual do hook segue intacto nos testes existentes.

- [x] T5 — Hook `useAbrirRecibo`
  - Arquivos: `ComprovantePublico/useAbrirRecibo.ts`, `ComprovantePublico/useAbrirRecibo.test.tsx`
  - Pronto quando: dado um `tokenRecibo`, aguarda `liberarHistorico` e chama `router.replace('/recibo/{token}')` uma única vez; sem token não faz nada.

- [x] T6 — Tela `SaidaRegistrada`
  - Arquivos: `ComprovantePublico/SaidaRegistrada.tsx`, `ComprovantePublico/SaidaRegistrada.styles.ts` (ou estilos compartilhados), `ComprovantePublico/SaidaRegistrada.test.tsx`
  - Pronto quando: mostra título "Saída registrada", "Saída registrada às {horário}" e o texto de apoio; exibe empresa e placa só quando informadas; `role="status"`, foco no título ao montar e rolagem ao topo; usa só tokens do tema; testes cobrem com e sem empresa e placa.

- [x] T7 — Integrar a verificação em `ComprovantePublico`
  - Arquivos: `ComprovantePublico/ComprovantePublico.tsx`, `ComprovantePublico/index.ts` (se preciso)
  - Pronto quando: `useSituacaoSaida` roda com o comprovante carregado e `pixConfirmado = estaPago`; desfecho recibo mostra `Carregando` e abre o recibo via `useAbrirRecibo`; desfecho sem valor mostra `SaidaRegistrada`; no pátio a tela não muda; testes existentes do comprovante e do Pix continuam passando.

- [x] T8 — Conferir a situação no 404 do comprovante (RF9)
  - Arquivos: `ComprovantePublico/ComprovantePublico.tsx`, `ComprovantePublico/ComprovantePublico.situacao.test.tsx`
  - Pronto quando: ao receber `not_found` do comprovante, a página mostra `Carregando` e consulta a situação uma vez (sem retry); recibo abre o recibo, sem valor mostra `SaidaRegistrada` sem empresa e placa, e no pátio ou erro cai em "Comprovante não encontrado"; testes de integração cobrem esses caminhos e a liberação do histórico com a tela do Pix aberta.

- [ ] T9 — Verificação final
  - Arquivos: —
  - Pronto quando: `npm run lint` e `npm test` passam, `npm run build` conclui, e há conferência manual com o veículo no pátio, saída com valor e saída sem valor; pendências de contrato com o back (nomes dos campos, código do 404, limite de consultas) listadas no relatório.
