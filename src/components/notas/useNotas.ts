"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  descartarNota,
  desfazerLancamento,
  editarLancamento,
  getNota,
  lancarNota,
  listNotasLancadas,
  listNotasPendentes,
  restaurarNota,
} from "@/lib/api/services/notaFiscal";
import type { LancamentoPayload, PeriodoNotas } from "@/types/notaFiscal";
import { NOTA_DETALHE_KEY, NOTAS_LANCADAS_KEY, NOTAS_PENDENTES_KEY } from "./notasKeys";

// Solicitações dos clientes aguardando lançamento; o back não pagina.
export function useNotasPendentes() {
  return useQuery({
    queryKey: NOTAS_PENDENTES_KEY,
    queryFn: listNotasPendentes,
    refetchOnWindowFocus: false,
  });
}

// Notas lançadas no período; cada período tem a própria consulta em cache.
export function useNotasLancadas(periodo: PeriodoNotas) {
  return useQuery({
    queryKey: [...NOTAS_LANCADAS_KEY, periodo.de, periodo.ate],
    queryFn: () => listNotasLancadas(periodo),
    refetchOnWindowFocus: false,
  });
}

// Detalhe e histórico de um pedido; só consulta com o diálogo aberto (`id` nulo desliga a consulta).
export function useDetalheNota(id: number | null) {
  return useQuery({
    queryKey: [...NOTA_DETALHE_KEY, id],
    queryFn: () => getNota(id as number),
    enabled: id !== null,
    refetchOnWindowFocus: false,
  });
}

// Qualquer ação muda as duas listas e o detalhe do pedido: todas as consultas de notas são refeitas.
function useInvalidarNotas() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: NOTAS_PENDENTES_KEY }),
      queryClient.invalidateQueries({ queryKey: NOTAS_LANCADAS_KEY }),
      queryClient.invalidateQueries({ queryKey: NOTA_DETALHE_KEY }),
    ]);
}

export function useLancarNota() {
  const invalidar = useInvalidarNotas();
  return useMutation({
    mutationFn: ({ id, dados }: { id: number; dados: LancamentoPayload }) => lancarNota(id, dados),
    onSettled: invalidar,
  });
}

export function useEditarLancamento() {
  const invalidar = useInvalidarNotas();
  return useMutation({
    mutationFn: ({ id, dados }: { id: number; dados: LancamentoPayload }) => editarLancamento(id, dados),
    onSettled: invalidar,
  });
}

export function useDesfazerLancamento() {
  const invalidar = useInvalidarNotas();
  return useMutation({
    mutationFn: ({ id, motivo }: { id: number; motivo: string }) => desfazerLancamento(id, motivo),
    onSettled: invalidar,
  });
}

export function useDescartarNota() {
  const invalidar = useInvalidarNotas();
  return useMutation({ mutationFn: (id: number) => descartarNota(id), onSettled: invalidar });
}

export function useRestaurarNota() {
  const invalidar = useInvalidarNotas();
  return useMutation({ mutationFn: (id: number) => restaurarNota(id), onSettled: invalidar });
}
