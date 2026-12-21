"use client";

import { useQuery } from "@tanstack/react-query";
import { consultarTabelaAntecipado } from "@/lib/api/services/recebimentoAntecipado";
import type { EntradaRegistrada } from "@/types/veiculo";

export const TABELA_ANTECIPADO_KEY = "tabela-preco";

// Valores e horários limite da tabela de preço do veículo recém-registrado.
export function useTabelaAntecipado(entrada: Pick<EntradaRegistrada, "patioId" | "dataHoraEntrada">) {
  return useQuery({
    queryKey: [TABELA_ANTECIPADO_KEY, entrada.patioId],
    queryFn: ({ signal }) => consultarTabelaAntecipado(entrada.patioId, entrada.dataHoraEntrada, signal),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });
}
