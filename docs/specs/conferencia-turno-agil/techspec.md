# Tech Spec: Conferência Ágil de Turno e Fechamento

## Referências
- PRD: ./prd.md
- Design: ./design.md (a seção abaixo apenas referencia e concretiza)

## Design
- **Telas/estados:** modal único de conferência (Assumir turno e Fechar caixa), com os estados padrão, preenchendo, erro de campo, erro de API, enviando e sucesso (troca para `ResumoFechamento`, que não muda). Detalhe em `design.md`.
- **Componentes do design system reaproveitados:** `Modal` (`size="sm"`, tela cheia no celular), `Button`, `ErrorBanner`, `Textarea` (já existe em `src/components/ui/Textarea`), `StatusBadge` via `Diferenca`.
- **Componentes novos:**
  - `src/components/ui/CampoValor/` (`CampoValor.tsx`, `CampoValor.styles.ts`, `index.ts`, teste): campo monetário grande com prefixo "R$", rótulo, erro e slot `esperado`. Usa o teclado próprio (`TECLADO_DECIMAL`) e `maskMoney`/`parseMaskedMoney` de `src/lib/money.ts`, como `PagamentoSaida` e `LancamentoForm`. Mesmo contrato de props do `Input` (`label`, `error`, `teclado`, `disabled`).
  - `src/components/caixa/ConferenciaTurno.tsx` + `ConferenciaTurno.styles.ts`: compõe contexto, três `CampoValor` com faixa "Esperado pelo sistema", observação e rodapé de totais. `FaixaEsperado` e `TotaisTurno` ficam dentro deste arquivo/estilos (só têm uso aqui; promover ao `ui` quando houver segundo uso).
- **Tokens de tema:** nenhum novo. Mapa completo em `design.md` §3.

## Arquitetura da solução

### Arquivos
| Arquivo | Ação |
|---|---|
| `src/components/caixa/conferenciaAgrupada.ts` (+ `.test.ts`) | **Novo.** Funções puras: esperados, distribuição da maquininha, montagem das conferências e totais. |
| `src/components/caixa/ConferenciaTurno.tsx` / `.styles.ts` | **Novo.** Apresentação do formulário (Client Component). |
| `src/components/ui/CampoValor/*` | **Novo.** Campo monetário do design system. |
| `src/components/caixa/useConferencia.ts` | **Reescrito.** Estado `{ fundoCaixa, dinheiro, maquininha, observacao }`, validação e `montar()` que devolve o payload da API. |
| `src/lib/schemas/caixa.ts` | `conferenciaSchema` passa a `{ fundoCaixa, dinheiro, maquininha, observacao }` (os três valores opcionais, vazio = zero). `toConferencias` é removido (substituído por `conferenciaPorForma`). |
| `src/components/caixa/PassarTurnoModal.tsx` | Usa `ConferenciaTurno`; mantém `useMutation(passarTurno)` e a busca do turno encerrado para o resumo. |
| `src/components/caixa/FecharCaixaModal.tsx` | Usa `ConferenciaTurno`; mantém `useMutation(fecharCaixa)` e as duas fases. |
| `src/components/caixa/ConferenciaFields.tsx` | **Removido** (sem outros usos; confirmado por busca). |
| Testes: `CaixaModais.test.tsx`, `src/lib/schemas/caixa.test.ts` | Atualizados para o novo formulário. |

Sem mudança em `src/types/caixa.ts` nem em `src/lib/api/services/caixa.ts`: o contrato da API (`PassagemTurnoInput`, `FecharCaixaInput`, conferências por forma) permanece idêntico. A mudança é só na tela e na tradução dela para esse contrato.

### Regras (em `conferenciaAgrupada.ts`)
Entradas: `turno.formasPagamento` (`valorEsperado` por forma), `turno.valorFundoCaixa`.

1. **Grupos.** `dinheiro` = forma `FORMA_PAGAMENTO.Dinheiro`. `maquininha` = **todas as demais formas** devolvidas no turno (Pix, débito, crédito e também boleto/transferência, se vierem). Assim nenhuma forma com movimento fica fora (RF11).
2. **Esperados.**
   - Fundo: `turno.valorFundoCaixa`.
   - Dinheiro: `valorEsperado` da forma Dinheiro (já sem fundo, conforme `types/caixa.ts`); `0` se a forma não vier.
   - Maquininha: soma de `valorEsperado` das demais formas.
3. **Distribuição da maquininha** (`distribuirMaquininha(formas, total)`): reparte o valor informado entre as formas do grupo **proporcionalmente ao esperado**, em centavos (inteiros), com o resto de arredondamento na última forma, de modo que a soma seja exatamente o informado. Se o esperado do grupo for 0 e o informado > 0, o valor inteiro vai para a primeira forma do grupo. Informado vazio = 0 em todas. Efeito: a diferença total está correta; a diferença por forma é uma estimativa proporcional, o que fica registrado no resumo (ver Riscos).
4. **Payload de conferência** (`conferenciaPorForma`): uma entrada por forma do turno, `{ formaPagamento, valorInformado }`, com Dinheiro = campo "Dinheiro recebido" e as demais conforme a regra 3.
5. **`valorFundoCaixa`** enviado à API:
   - **Fechar caixa:** o "Fundo de caixa" digitado, ou `null` se vazio (como hoje).
   - **Assumir turno:** o que fica fisicamente na gaveta para o novo turno. Fundo vazio ⇒ `null` (a API assume fundo do turno encerrado + dinheiro conferido, comportamento atual). Fundo preenchido ⇒ **fundo digitado + dinheiro digitado**, porque o operador que assume recebe a gaveta inteira (fundo + dinheiro) e é isso que o turno novo carrega.
6. **Totais** (`totaisConferencia`): `totalTurno = dinheiro + maquininha`; `totalEmCaixa = totalTurno + fundo`; campos vazios/ inválidos contam 0. Calculado a cada render a partir dos valores do formulário (sem estado derivado).
7. **Diferença em tempo real:** `digitado − esperado` por campo, mostrada com `Diferenca` somente quando o campo foi preenchido (vazio não acusa falta antes de digitar).

### Validação (Zod)
- Os três valores: opcionais, aceitam vazio (= 0), valor presente precisa ser número não negativo (`parseMoney`), mensagem existente "Informe um valor válido, ex.: 15,00".
- **Maquininha > 0 sem nenhuma forma eletrônica no turno** (ou Dinheiro > 0 sem a forma Dinheiro): erro no campo ("Este turno não teve movimento em maquininha"), pois não há forma da API onde registrar o valor. Valor 0/vazio passa.
- Observação: `trim`, `maxLength` 200 no `Textarea`.

### Client vs Server
Tudo Client Component (`"use client"`), pois depende de estado de formulário, mutations do TanStack Query e teclado de toque. A página `CaixaPage` e os dados do turno não mudam.

### Dados de contexto do cabeçalho
- Assumir turno: nome do usuário que sai = `turno.usuario`; período = `formatTime(turno.dataHoraInicio)` → hora atual. "RECEBENDO DE …" e "TURNO DE …" sem novo dado de API.
- Hora final: hora atual do relógio do cliente, calculada na abertura do modal (não atualiza enquanto aberto).

## Decisões técnicas e trade-offs
- **Funções puras em arquivo próprio** em vez de lógica dentro do hook/modal: as regras de agrupamento e distribuição são o ponto de maior risco financeiro e ficam testáveis sem React.
- **Distribuição proporcional** em vez de jogar a diferença numa única forma: não inventa uma forma "culpada"; a soma e a diferença total ficam exatas. Contra: o por-forma é aproximado. Aceito porque o operador não conta PIX/cartão por forma (a maquininha dá um total).
- **Grupo maquininha = tudo que não é dinheiro** (e não só PIX + cartões): evita perder boleto/transferência (RF11) sem pedir novo campo.
- **Mantém o contrato da API**; nada de endpoint novo. Mudança reversível e restrita ao front.
- **`CampoValor` no `ui`** (pode servir a outros fluxos de valor), enquanto `FaixaEsperado`/`TotaisTurno` ficam locais até haver reuso.
- **Cancelar removido do rodapé** (design): Esc e "×" já fecham; `closeOnBackdrop={false}` enquanto houver valor digitado ou mutation pendente, para não perder dados por toque acidental no fundo.
- **Reutiliza `ResumoFechamento`** sem alterações: o resumo e o PDF continuam por forma.

## Riscos / pontos de atenção
1. **Semântica do fundo na passagem de turno** (regra 5): "fundo digitado + dinheiro digitado" é a leitura mais coerente com o padrão da API ("fundo do encerrado + dinheiro conferido"), mas **precisa de validação com o negócio/backend** antes de implementar a tarefa de envio. Se a intenção for outra (ex.: só o fundo digitado), muda uma linha em `conferenciaAgrupada.ts`; testes cobrem os dois cenários.
2. **Diferença por forma aproximada** no resumo/PDF quando a maquininha difere do esperado. O total do turno está correto. Pode-se adicionar nota no resumo ("PIX e cartões conferidos em conjunto") — sugerido como pequena tarefa.
3. **Turno sem forma Dinheiro ou sem formas eletrônicas** devolvido pela API: tratado pela validação acima; testar explicitamente.
4. **Arredondamento:** trabalhar em centavos inteiros na distribuição para evitar `0,1 + 0,2`.
5. **Teclado de toque + rodapé fixo:** conferir no celular que o `Modal` com `--teclado-altura` mantém totais e botão visíveis e que o campo focado rola para a área visível.
6. **Testes existentes** (`CaixaModais.test.tsx`, `schemas/caixa.test.ts`) dependem do formulário por forma e precisam ser reescritos; `ResumoFechamento.test.tsx` e PDFs não devem mudar.
7. Hora final do cabeçalho vem do relógio do cliente; pode divergir levemente do servidor (informativo apenas).

## Fora de escopo técnico
- Mudanças na API ou em `types/caixa.ts` / `services/caixa.ts`.
- Alterar `ResumoFechamento`, comprovante em PDF, `Diferenca` ou a página do caixa (além da nota opcional do risco 2).
- Conferência às cegas, multi-caixa, retirada (sangria) e demais telas do caixa.
- Novos tokens de tema.
- Promover `FaixaEsperado`/`TotaisTurno` ao design system (aguardar segundo uso).

## Atualização: contrato por grupo (retorno do back, 2026-11-30)
O backend passou a receber a conferência agrupada: `conferencias: [{ grupo: 1, valorInformado }, { grupo: 2, valorInformado }]`, em que `grupo 1` é o "Dinheiro recebido" (sem o fundo) e `grupo 2` é o "Recebido maquininha (PIX + Cartão)"; `valorFundoCaixa` é o campo "Fundo de caixa".
- Deixam de valer a distribuição proporcional da maquininha entre as formas, a regra "fundo + dinheiro" na passagem de turno e a validação "turno sem forma eletrônica". Resolvem-se assim as duas questões em aberto do PRD.
- `conferenciaAgrupada.ts` agora só monta os dois grupos (`conferenciaPorGrupo`) e envia o fundo digitado (`valorFundoEnvio`); a nota de "diferença aproximada" no `ResumoFechamento` foi removida.
- A passagem de turno usa o mesmo formato (confirmar com o back). O formato da resposta (resumo por forma ou por grupo) ainda não foi informado.
