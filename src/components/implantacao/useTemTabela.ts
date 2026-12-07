"use client";

import { useQuery } from "@tanstack/react-query";
import { listPrecos } from "@/lib/api/services/preco";

// Sob o prefixo "precos": criar ou editar uma tabela invalida esta consulta também.
export function useTemTabela(ativa = true) {
  return useQuery({
    queryKey: ["precos", "tem-tabela"],
    queryFn: async () => (await listPrecos({ pagina: 1, tamanhoPagina: 1 })).items.length > 0,
    enabled: ativa,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });
}
