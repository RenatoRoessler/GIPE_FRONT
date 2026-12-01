"use client";

import { ErroDeTela } from "@/components/layout/ErroDeTela";

// Erro ao desenhar qualquer tela da área logada: o AppShell (menu e cabeçalho) continua visível.
export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return <ErroDeTela onTentarNovamente={retry} />;
}
