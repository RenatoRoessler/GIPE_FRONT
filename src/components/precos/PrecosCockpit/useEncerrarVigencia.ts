"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updatePreco } from "@/lib/api/services/preco";
import { encerrarVigencia } from "@/lib/api/services/preco.mapper";
import type { PrecoView } from "@/types/preco";
import { PRECOS_QUERY_KEY } from "./usePrecos";

// Encerra a vigência agora: a API só tem o PUT que substitui a tabela inteira, então reenvia todos os dados com o fim preenchido.
export function useEncerrarVigencia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (preco: PrecoView) => updatePreco(preco.rotatividadeId, encerrarVigencia(preco, new Date())),
    onSuccess: (_resultado, preco) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: PRECOS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ["preco", preco.rotatividadeId] }),
      ]),
  });
}
