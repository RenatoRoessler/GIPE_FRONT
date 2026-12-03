# Tech Spec: Área do Mensalista

## Referências
- PRD: [prd.md](prd.md)
- Design: [design.md](design.md)
- API: Swagger consultado em 03/12/2026 (`mensalista-area/*`)

## Design
Definido em [design.md](design.md): tema claro fixo, coluna de 390px, navegação inferior com 5 abas. Token novo: `layout.appClienteWidth`.

## Arquitetura da solução

### Rotas (`src/app/mensalista/`)
| Rota | Tela | Acesso |
|---|---|---|
| `/login` (opção Mensalista; `/mensalista/login` redireciona para ela), `/mensalista/esqueci-senha` | acesso | público |
| `/mensalista/criar-senha?t=`, `/mensalista/redefinir-senha?t=` | senha pelo link (**suposição, confirmar com o backend**) | público |
| `/mensalista` | Início | sessão do mensalista |
| `/mensalista/contratos`, `/[id]`, `/[id]/comprovante/[placa]`, `/[id]/texto` | Contratos | sessão |
| `/mensalista/utilizacao` | Utilização | sessão |
| `/mensalista/pagamentos`, `/pagamentos/[mensalistaId]/pix` | Pagamentos e PIX (a confirmação é um estado da tela) | sessão |
| `/mensalista/conta`, `/conta/senha` | Conta | sessão |

- `layout.tsx` (Server): metadata (`noindex`, `referrer: no-referrer`) e um Client Component com `ThemeProvider lightTheme`, `QueryClientProvider` próprio e `SessaoMensalistaProvider`.
- Grupo `(autenticado)/layout.tsx`: guarda de sessão e `AppShell` com a navegação.
- `page.tsx` são Server Components finos; as telas são Client Components.
- `src/proxy.ts`: incluir `/mensalista` em `PUBLIC_PATHS`. A comparação é por segmento, então `/mensalistas` (gestão) continua protegida. Cobrir em `proxy.test.ts`.

### Sessão (separada da sessão interna)
- `src/lib/api/clientMensalista.ts`: instância axios própria. **Não usar `api`**, que anexa o token interno e, em 401, leva ao `/login`.
- `src/lib/mensalistaSessao.ts`: `accessToken` em memória e `sessionStorage`; `refreshToken` em `localStorage`, só com "manter conectado". Nunca usar o cookie `gipe_token`.
- Em 401: renovar uma vez e repetir a chamada; se falhar, limpar a sessão e o cache e ir para `/mensalista/login`.
- O `refreshToken` gira a cada uso, e reutilizar um antigo derruba todas as sessões. Por isso a renovação é única (uma promessa compartilhada) e serializada entre abas com `navigator.locks`, relendo o armazenamento dentro do lock.
- Sair e redefinir senha limpam sessão e cache.

### API e dados
- `src/types/areaMensalista.ts`: conta, veículo no pátio, contrato (lista e detalhe), passagem, cobrança, PIX.
- `src/lib/api/services/areaMensalistaAcesso.ts`, `areaMensalista.ts` e `areaMensalista.mapper.ts` (com testes), seguindo o padrão dos serviços atuais.
- `src/lib/schemas/areaMensalista.ts`: login, documento e senhas (mínimo 8), usando `lib/documento.ts`.
- As situações (`EM_DIA`, `VENCENDO`, `VENCIDA`, `AGUARDANDO_PRIMEIRO_PAGAMENTO`, `REATIVACAO_LIBERADA`, `INATIVO`) e `situacaoTexto` vêm do backend. O front só escolhe o tom; **não recalcula datas nem a janela de 5 dias**.
- O botão de pagar depende só de `pagamentoDigitalDisponivel`; a data vem de `pagamentoAbreEm`.

### Atualização automática
| Dado | Intervalo |
|---|---|
| Pátio (Início, detalhe, comprovante) | 30 s |
| Situação do PIX | 4 s, até pago, cancelado, depois da baixa ou expirado |

Só com a aba visível (padrão do TanStack Query). Ao pagar, invalidar contratos, cobranças e pátio.

### Componentes (`src/components/area-mensalista/`)
`AppShell`, `NavCliente`, `TicketPatio`, `CartaoContrato`, `CartaoCobranca`, `LinhaPassagem`, `ListaDados`, e uma pasta por tela. Reaproveitar os componentes de `ui` listados no design, `useWakeLock`, e o mapeamento de `proximaFaixa` do comprovante público.

O conteúdo do QR do ticket deve ser o mesmo do Ticket Digital (`ticketLink.ts`), para o leitor do operador funcionar sem mudança.

### Alterações no que já existe
- `services/contrato.ts` e `types/contrato.ts`: o aceite passa a devolver `possuiContaApp` e `tokenAcesso`. `ConfirmacaoAceite` oferece "Criar senha" ou "Entrar no app".
- `services/mensalista.ts`: `enviarAcessoApp(id)` e `consultarDocumento(documento)`.
- `MensalistaFichaModal`: ação de enviar acesso, só com contrato aceito.
- `MensalistaModal`: aviso de documento já usado (consulta quando o documento está completo e válido).

## Decisões técnicas e trade-offs
- **Mesmo app, área isolada** em vez de projeto separado: reaproveita componentes, tema e publicação.
- **Guarda no cliente**: a sessão não está em cookie, então o proxy não a valida. Os dados são protegidos pela API.
- **Token em `localStorage`**: o front chama a API direto, sem backend próprio para cookie `HttpOnly`. Mitigado pela CSP com nonce e pela rotação. Se o backend puder emitir o refresh em cookie `HttpOnly`, é melhor.
- **PIX sem reaproveitar `usePagamentoPix`**: ele é preso ao fluxo do ticket. Reaproveitar só as peças visuais que couberem. O copia e cola fica só em memória.
- Voltar ao PIX chama de novo a geração; o backend devolve o mesmo PIX enquanto válido.

## Riscos / pontos de atenção
- **Formato das respostas** não tem schema no Swagger. Antes de fechar os mapeadores, coletar respostas reais, o que exige um mensalista de teste com senha, de preferência fora de produção. Não gerar PIX nem enviar e-mails em dados reais sem autorização.
- **Rotas dos links de e-mail** são suposição.
- **CORS**: confirmar que a API aceita o domínio do app nas rotas novas.
- O manifest do PWA abre o app interno; um mensalista que instalar pela área cairia no `/login` de gestão. Tratar à parte.
- A área exibe dados pessoais: não registrar token, documento ou PIX em log.

## Testes
Vitest: mapeadores, renovação de sessão (inclusive chamadas simultâneas), proxy, esquemas e estados de cada tela. Ao final, `npm run lint` e `npm run build`.

## Fora de escopo técnico
Manifest/PWA próprio, notificações, cache offline e os demais itens fora de escopo do PRD.
