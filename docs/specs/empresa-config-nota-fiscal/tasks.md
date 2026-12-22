# Tasks: Configuração de nota fiscal na edição da empresa

Referências: ./prd.md, ./techspec.md

- [x] T1 — Tipos e serviço completos
  - Arquivos: `src/types/notaFiscal.ts`, `src/lib/api/services/notaFiscal.ts`, `notaFiscal.test.ts`
  - Pronto quando: `ConfiguracaoNota` e `ConfiguracaoNotaPayload` têm todos os campos do Swagger e `getConfiguracaoNota` os mapeia, com teste de resposta completa e de campos ausentes.

- [x] T2 — Schema e montagem do payload
  - Arquivos: `src/lib/schemas/configuracaoFiscal.ts` e teste
  - Pronto quando: valida IBGE (7), tributação nacional (6), municipal (até 3), NBS (9), inscrição (até 20), alíquota (0–100, 2 casas, vírgula), discriminação (até 1000); `toPayload` preserva modo, série e emissão automática.

- [x] T3 — Grupo "Nota fiscal"
  - Arquivos: `src/components/empresa/NotaFiscalSecao/*`
  - Pronto quando: carrega ao abrir, mostra leitura (CNPJ, razão social, certificado), campos, sugeridos, salvar/descartar, erro, 403 e carregando; testes cobrem cada caso.

- [x] T4 — Ligar em Minha empresa
  - Arquivos: `EmpresaSecoes.tsx`, `EmpresaForm.tsx`, testes existentes
  - Pronto quando: o grupo aparece em Minha empresa e não em Nova empresa; testes atuais passam.

- [x] T5 — Verificação
  - Pronto quando: lint, tsc, testes das pastas afetadas e build passam; conferido no navegador (celular e desktop).
