"use client";

import { useQuery } from "@tanstack/react-query";
import * as area from "@/lib/api/services/areaMensalista";
import { consultarConta } from "@/lib/api/services/areaMensalistaAcesso";
import type { PeriodoUtilizacao } from "@/types/areaMensalista";

// O pátio se atualiza sozinho (o intervalo pausa com a aba escondida).
export const INTERVALO_PATIO_MS = 30_000;

export const useConta = () => useQuery({ queryKey: ["mensalista", "conta"], queryFn: consultarConta });
export const usePatioCliente = () =>
  useQuery({ queryKey: ["mensalista", "patio"], queryFn: area.consultarPatio, refetchInterval: INTERVALO_PATIO_MS });
export const usePatioDoContrato = (id: number) =>
  useQuery({
    queryKey: ["mensalista", "patio", id],
    queryFn: () => area.consultarPatioDoContrato(id),
    refetchInterval: INTERVALO_PATIO_MS,
  });
export const useContratos = () => useQuery({ queryKey: ["mensalista", "contratos"], queryFn: area.listarContratos });
export const useContrato = (id: number) =>
  useQuery({ queryKey: ["mensalista", "contrato", id], queryFn: () => area.consultarContrato(id) });
export const useTextoContrato = (id: number) =>
  useQuery({ queryKey: ["mensalista", "texto", id], queryFn: () => area.consultarTextoContrato(id) });
export const useCobrancas = () => useQuery({ queryKey: ["mensalista", "cobrancas"], queryFn: area.consultarCobrancas });
export const useUtilizacao = (periodo: PeriodoUtilizacao) =>
  useQuery({ queryKey: ["mensalista", "utilizacao", periodo], queryFn: () => area.consultarUtilizacao(periodo) });
