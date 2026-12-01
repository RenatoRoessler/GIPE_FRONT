# GIPE (Murel)

Sistema de gestão para estacionamentos, valets e lava-rápidos: entrada e saída de veículos, pátio, caixa, financeiro, preços, mensalistas, convênios e notas. O contexto de produto está em [`PRODUCT.md`](./PRODUCT.md).

**Stack:** Next.js (App Router) + TypeScript + styled-components + TanStack Query/Form + Zod. Testes com Vitest e Testing Library.

> Esta versão do Next.js tem mudanças de API. Antes de mexer em convenções do framework, leia o guia correspondente em `node_modules/next/dist/docs/` (veja [`AGENTS.md`](./AGENTS.md)).

## Como rodar

```bash
npm install          # o postinstall copia os arquivos do leitor de placa (OCR) para public/ocr
cp .env.example .env.local   # ajuste NEXT_PUBLIC_API_URL
npm run dev          # http://localhost:3000
```

Use **npm** (`package-lock.json`); não há `yarn.lock` no repositório.

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento. Chama a API pelo proxy `/api-proxy` para evitar CORS. |
| `npm run lint` | ESLint. |
| `npm test` | Vitest (`vitest run`). |
| `npx tsc --noEmit` | Checagem de tipos. |
| `npm run build` / `npm start` | Build e servidor de produção do ambiente atual. |
| `npm run build:hml` / `build:azl` / `build:prod` | Build com o `.env.<ambiente>` correspondente (`start:*` faz o mesmo para subir). |
| `npm run generate:changelog` | Regenera `src/generated/version.json` e `changelog.json` (usado pela skill `commit`). |
| `npm run generate:icons` | Regenera os ícones do PWA. |

## Ambientes

`NEXT_PUBLIC_APP_ENV` aceita `dev`, `hml`, `azl` e `prod`. As variáveis lidas pelo navegador ficam em `src/lib/api/env.ts`:

- `NEXT_PUBLIC_API_URL`: URL base da API (obrigatória).
- `NEXT_PUBLIC_API_TIMEOUT_MS`: tempo limite das chamadas (padrão 30000).

Os arquivos `.env.hml`, `.env.azl` e `.env.prod` são versionados; `.env.local` não é. O deploy em produção é feito por `deploy.bat`.

## Estrutura

```
src/app          rotas (App Router); (app)/ é a área logada; login, adesão, comprovante, recibo, ticket e contrato são públicos
src/components   componentes por domínio (caixa, financeiro, patio, veiculos...) e o design system em ui/
src/lib          API (axios + serviços), sessão, schemas Zod, utilitários
src/hooks        hooks compartilhados
src/styles       tema (theme.ts): cores, espaço, tipografia e breakpoints
src/proxy.ts     controle de acesso por perfil e Content-Security-Policy com nonce
docs/specs       PRD, tech spec e tasks de cada feature
```

## Segurança e sessão

- A sessão é um JWT em cookie (`gipe_token`, 8 h). Um 401 numa chamada com o token da sessão encerra a sessão e leva ao login com aviso (`src/lib/api/sessaoExpirada.ts`).
- A CSP é montada por requisição em `src/proxy.ts` (`src/lib/csp.ts`): scripts só rodam com nonce. Por isso as páginas são renderizadas a cada requisição (`await connection()` em `src/app/layout.tsx`).
- Erros de renderização na área logada caem em `src/app/(app)/error.tsx`; no layout raiz, em `src/app/global-error.tsx`.

## Como desenvolver

Features novas seguem o fluxo spec-driven (`criar-prd → claude-design → criar-techspec → criar-tasks → executar-task`), descrito em [`docs/PROCESSO-SPEC-DRIVEN.md`](./docs/PROCESSO-SPEC-DRIVEN.md). Decisões visuais usam o tema e os componentes de `src/components/ui`; nunca valores soltos. Commits seguem Conventional Commits. Antes de finalizar: `npm run lint`, `npx tsc --noEmit`, `npm test` e, se a mudança for relevante, `npm run build`.
