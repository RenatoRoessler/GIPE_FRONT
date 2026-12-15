"use client";

import { useQuery } from "@tanstack/react-query";
import { isForbiddenError } from "@/lib/api/errors";
import { listAllPrecos } from "@/lib/api/services/preco";
import type { PrecoView } from "@/types/preco";

export const PRECOS_QUERY_KEY = ["precos", "todas"] as const;

export type UsePrecos =
  | { status: "carregando" }
  | { status: "erro"; erro: string; semPermissao: boolean; refetch: () => void }
  | {
      status: "pronto";
      todas: PrecoView[];
      // Revalidando em segundo plano (ex.: depois de salvar no cadastro).
      atualizando: boolean;
    };

// A API só aceita `pagina` e `tamanhoPagina`, então a carga é completa e o filtro por tipo e situação acontece em memória
// (ver `filtros.ts`). Se a API passar a filtrar no servidor, a troca é só neste hook.
export function usePrecos(): UsePrecos {
  const query = useQuery({
    queryKey: PRECOS_QUERY_KEY,
    queryFn: listAllPrecos,
    refetchOnWindowFocus: false,
  });

  if (query.data === undefined) {
    return query.isError
      ? { status: "erro", erro: query.error.message, semPermissao: isForbiddenError(query.error), refetch: () => void query.refetch() }
      : { status: "carregando" };
  }

  return { status: "pronto", todas: query.data, atualizando: query.isFetching };
}
