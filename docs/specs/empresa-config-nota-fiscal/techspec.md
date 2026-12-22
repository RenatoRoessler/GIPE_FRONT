# Tech Spec: Configuração de nota fiscal na edição da empresa

## Referências
- PRD: ./prd.md
- Contrato: `GET/PUT /nota-fiscal/configuracao` (Swagger local, 22/12/2026). O GET devolve `configurada`, `cnpj`, `razaoSocial`, todos os campos do DTO, `possuiCertificado`, `certificadoCnpj`, `certificadoValidade`, `certificadoDataEnvio` e `camposSugeridos[]`. Campo não enviado no PUT mantém o valor gravado; no modo Automático `regimeTributario` e `codigoMunicipioIbge` são obrigatórios; Municipal só aceita Assistido.

## Design
- Mais um `AccordionItem` "Nota fiscal" em `EmpresaSecoes`, depois de Pagamentos, fechado por padrão, com o resumo "Emissor Nacional · Produção" (ou "Não configurada").
- Dentro: bloco somente leitura (CNPJ, razão social, certificado), `OptionField` (onde emite, ambiente), `SelectField` (regime), `TextField` (códigos, inscrição, alíquota), `SwitchField` (ISS retido), `TextareaField` (discriminação), aviso "Sugerido" nos campos de `camposSugeridos`, e rodapé do grupo com **Descartar alterações** e **Salvar**.
- Só tokens do tema; componentes: `Accordion`, `OptionGroup`, `Select`, `Input`, `Switch`, `Textarea`, `Button`, `ErrorBanner`, `Skeleton`, `InlineNotice`, `Toast`. Nada novo no design system.
- Celular: uma coluna; a partir de `sm`, os códigos em grade de duas colunas.

## Arquitetura
- `src/types/notaFiscal.ts`: `ConfiguracaoNota` passa a ter todos os campos do GET; `ConfiguracaoNotaPayload` ganha os opcionais do DTO (inscrição, códigos, alíquota, ISS retido, discriminação, série, emissão automática).
- `src/lib/api/services/notaFiscal.ts`: `getConfiguracaoNota` mapeia todos os campos (leitura tolerante); `salvarConfiguracaoNota` já existe.
- `src/lib/schemas/configuracaoFiscal.ts`: schema zod do formulário (strings) e `toPayload(values, config)` puro, que junta os valores editados com o que a tela não edita (modo, série, emissão automática).
- `src/components/empresa/NotaFiscalSecao/`: `NotaFiscalSecao.tsx` (Client; consulta com `enabled` = aberto, formulário com `useAppForm`, mutation, toast), `.styles.ts`, `index.ts`, teste.
- `EmpresaSecoes`: prop `notaFiscal?: boolean` (só `EmpresaForm` liga); o estado aberto/fechado do grupo é local.
- `queryKey` `["nota-fiscal", "configuracao"]` (a mesma do passo de implantação); o salvar atualiza o cache e marca `marcarNotaFiscalConfigurada()`.

## Decisões
- **Salvar próprio** em vez do Salvar da empresa: são endpoints e permissões diferentes (o da empresa não exige o perfil administrador fiscal), então misturar faria um 403 derrubar o salvar dos dados da empresa.
- **Consulta só ao abrir:** o GET chama ViaCEP e BrasilAPI quando não há configuração.
- **PUT completo** com os campos não editados vindos do GET, por segurança, mesmo o back mantendo o valor gravado.
- Sem entrada no painel lateral de seções: o estado da seção depende de uma consulta que só ocorre ao abrir.

## Riscos
- O comportamento exato do PUT para campos não enviados vem só da descrição do Swagger; por isso o payload é completo.
- Alíquota: digitada com vírgula; converter para número com no máximo 2 casas.
- 403 no GET para quem não é administrador: só o grupo mostra o aviso; o resto da tela segue.

## Fora de escopo técnico
Certificado A1, emissão automática, mudança no passo de implantação.
