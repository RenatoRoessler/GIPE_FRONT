# Tasks: Gorjeta Digital no Recibo da Saída

Referências: ./prd.md, ./techspec.md, ./design.md

Ordem por dependência: dados (T1–T3) → configuração (T4–T5) → apresentação reutilizável (T6) → recibo (T7–T10) → fechamento (T11). T4–T5 são independentes de T6–T10 e podem ser feitas antes ou depois.

- [x] T1 — Tipos da gorjeta
  - Arquivos: `src/types/veiculo.ts`, `src/types/configuracao.ts`
  - Descrição: acrescentar `GorjetaStatus`, `GorjetaRecibo`, `GorjetaEscolhida` e `gorjeta?: GorjetaRecibo | null` em `ReciboCliente`; trocar o comentário de `gorjetaDigital` ("Sem tela ainda: só é preservada").
  - Pronto quando: `npm run lint` e o `tsc` passam e nenhum uso existente de `ReciboCliente` quebra.

- [x] T2 — Mapeadores da gorjeta
  - Arquivos: `src/lib/api/services/gorjeta.mapper.ts`, `src/lib/api/services/gorjeta.mapper.test.ts`
  - Descrição: `fromGorjetaRecibo` (defensivo: `sugestoes` vazias vira `[1, 2, 5]`, `disponivel` só com `true` literal, status só 1 ou 2) e `fromGorjetaEscolhida` (lê `pixCopiaCola`/`pixExpiracao`; um sem o outro vira `ApiError("server")`; ambos ausentes vira `pedido: null`).
  - Pronto quando: testes cobrem resposta completa, campos ausentes, status inválido, Pix sem validade e Pix ausente (sem conta).

- [x] T3 — Serviço `escolherGorjeta` e recibo com gorjeta
  - Arquivos: `src/lib/api/services/gorjeta.ts`, `src/lib/api/services/gorjeta.test.ts`, `src/lib/api/services/patio.ts`, `src/lib/api/services/patio.test.ts`
  - Descrição: `escolherGorjeta(token, valor)` → `POST /Gorjeta/cliente { token, valor }` com valor arredondado a 2 casas; 404 vira `not_found`, 400 e 429 sobem como estão. `consultarRecibo` passa a aplicar `fromGorjetaRecibo(data.gorjeta)`.
  - Pronto quando: testes cobrem corpo enviado, 400, 404, 429, resposta sem Pix, e recibo com e sem o bloco `gorjeta`; o resto do recibo continua igual.

- [x] T4 — `useConexao` condicionada à permissão
  - Arquivos: `src/components/configuracoes/useRecebimento.ts` (+ teste em `useConfiguracao.test.tsx` ou novo `useRecebimento.test.tsx`)
  - Descrição: `useConexao(habilitada = true)` repassa `enabled`; sem a permissão a API não é chamada.
  - Pronto quando: teste confirma que com `habilitada = false` não há requisição e que o uso atual em `RecebimentoOnline` não muda.

- [x] T5 — Chave "Gorjeta digital" em Configurações (RF10, RF11)
  - Arquivos: `src/components/configuracoes/ConfiguracaoEntradaForm/ConfiguracaoEntradaForm.tsx` (+ `.styles.ts` se preciso, `.test.tsx`), `src/components/configuracoes/ConfiguracoesPage/ConfiguracoesPage.tsx` (+ teste)
  - Descrição: `Valores` ganha `gorjetaDigital`; `gravada`, `alterado` e `onSubmit` usam o valor do formulário (sem copiar `initial.gorjetaDigital`); `Fieldset` "Gorjeta" depois de "Recebimento" com `OPCAO_GORJETA_DIGITAL` (texto do `design.md`); prop `semContaConectada` mostra `InlineNotice`; a página calcula o valor com `useConexao(podeConectar)`.
  - Pronto quando: testes cobrem ligar e desligar a gorjeta e persistir, salvar outras opções preservando-a, aviso de conta não conectada (só com permissão), somente leitura com switch desabilitado e o `PUT` sempre com os sete campos.

- [x] T6 — `PagamentoPixTela` reutilizável
  - Arquivos: `src/components/veiculos/ComprovantePublico/PagamentoPixTela.tsx`, `PagamentoPixTela.test.tsx`
  - Descrição: props opcionais `titulo`, `rotulo`, `legenda`, `rotuloVoltar` com os padrões de hoje; exportar o invólucro fino `GorjetaPixTela` (título "Gorjeta por Pix", rótulo "Para o <operador>", legenda do recibo, voltar ao recibo). Sem duplicar estilos.
  - Pronto quando: os testes atuais de `PagamentoPixTela` e `ComprovantePublico.pix` passam sem alteração e há testes novos para os textos customizados.

- [x] T7 — Funções puras da gorjeta
  - Arquivos: `src/components/veiculos/ReciboPublico/gorjeta.ts`, `gorjeta.test.ts`
  - Descrição: `valorValido(texto, min, max)`, `opcoesDeValor(sugestoes)` (chips + "Outro") e `intervaloDeConsultaGorjetaMs({ pendente, limitado, naTelaPix })` reaproveitando `CONSULTA_*` de `pagamentoPix.ts`.
  - Pronto quando: testes cobrem limites inclusivos, arredondamento, vírgula decimal, faixa inválida e os três intervalos.

- [x] T8 — Hook `useGorjeta`
  - Arquivos: `src/components/veiculos/ReciboPublico/useGorjeta.ts`, `useGorjeta.test.tsx`
  - Descrição: estado `tela` (`recibo` | `pix`), `pedido` só em memória, `gerando`, `erro` (`indisponivel` | `limite` | `falha` | `sem-conta`), `escolher(valor)` e `voltar()`; `pushState` ao abrir a tela de Pix e `popstate` para voltar ao recibo, no padrão de `usePagamentoPix`.
  - Pronto quando: testes cobrem Pix gerado, resposta sem Pix, 400, 429, rede, duplo clique ignorado e botão voltar do navegador.

- [x] T9 — Bloco `GorjetaRecibo` e estado "Paga"
  - Arquivos: `src/components/veiculos/ReciboPublico/GorjetaRecibo.tsx`, `GorjetaConfirmada.tsx`, `GorjetaRecibo.styles.ts`, `GorjetaRecibo.test.tsx`
  - Descrição: bloco do design 1.1 com `QuickAmountChips`, `CampoValor` ("Outro", com foco e limites), botão principal, `InlineNotice` (sem conta), `ErrorBanner`, estado pendente ("Continuar pagando" e "Escolher outro valor"), expirado e pago. Só tokens do tema.
  - Pronto quando: testes cobrem cada estado da tabela do design (oculto, escolha, outro, gerando, pendente, expirado, sem conta, erro, paga), valor fora da faixa bloqueando o botão, foco no campo ao marcar "Outro" e mensagens em `role="status"`/`role="alert"`.

- [x] T10 — Integrar ao `ReciboPublico`
  - Arquivos: `src/components/veiculos/ReciboPublico/ReciboPublico.tsx`, `ReciboPublico.styles.ts`, `ReciboPublico.test.tsx`, `ReciboPublico.gorjeta.test.tsx`, `reciboSaidaPdf.test.ts`
  - Descrição: renderizar `GorjetaRecibo` entre `Slip` e `ReciboActions`; com `tela === "pix"` mostrar `GorjetaPixTela` no lugar do recibo; `refetchInterval` e `refetchOnWindowFocus` enquanto a gorjeta está pendente (mais lento sob 429); status 2 volta ao recibo, rola ao topo e anuncia "Gorjeta paga. Obrigado!"; `@media print` oculta o bloco e a tela de Pix; o PDF não inclui gorjeta.
  - Pronto quando: teste de integração percorre escolha → Pix → pagamento confirmado pela consulta; recibo sem `gorjeta` fica idêntico ao de hoje; testes do recibo, da nota fiscal e do PDF continuam passando.

- [ ] T11 — Verificação final
  - Arquivos: nenhum novo (ajustes que surgirem); `docs/specs/gorjeta-recibo/tasks.md`
  - Descrição: rodar `npm run lint`, os testes das áreas tocadas e `npm run build`; conferir manualmente em celular e desktop, nos temas claro e escuro, com o back local (`localhost:5000`): recibo com gorjeta ligada e desligada, e chave em Configurações. Validar o formato real da resposta do `POST /Gorjeta/cliente` e ajustar o mapeador se preciso.
  - Pronto quando: lint, testes e build passam; os critérios de aceite do PRD foram conferidos um a um; os `[A CONFIRMAR]` restantes estão listados no relato final.

  - Andamento (2026-12-12): `npm run lint`, `tsc` e `npm run build` passam; testes das áreas tocadas passam. Na suíte completa há 6 falhas que já existiam sem esta feature (`tokens.test.ts` por `Implantacao.styles.ts`, `PassoPagamento` e os três testes de 403 em Caixa, Minha Empresa e Usuários). Falta: conferência manual no celular/desktop com o back local e validar o formato real da resposta de `POST /Gorjeta/cliente`.
