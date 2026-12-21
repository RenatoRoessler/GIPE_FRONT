"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CAIXA_KEY } from "@/components/caixa/useCaixa";
import { PATIO_QUERY_KEY } from "@/components/patio/patioKeys";
import { registrarPagamentoAntecipado } from "@/lib/api/services/recebimentoAntecipado";
import type { PagamentoAntecipadoPayload } from "@/types/recebimentoAntecipado";

// Registra o recebimento. Nada é dado como pago antes da resposta do servidor (sem atualização otimista).
export function usePagamentoAntecipado(patioId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: PagamentoAntecipadoPayload) => registrarPagamentoAntecipado(patioId, payload),
    onSuccess: () => {
      // O veículo passa a ter valor antecipado e o valor entrou no caixa.
      void queryClient.invalidateQueries({ queryKey: PATIO_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: CAIXA_KEY });
    },
  });
}
