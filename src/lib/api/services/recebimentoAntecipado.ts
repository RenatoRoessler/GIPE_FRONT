import type { PagamentoAntecipadoPayload, TabelaAntecipado } from "@/types/recebimentoAntecipado";
import { api } from "../client";
import { fromTabelaAntecipado } from "./recebimentoAntecipado.mapper";

// Valores e horários limite da tabela de preço do veículo no pátio. O horário limite conta a partir da entrada.
export async function consultarTabelaAntecipado(
  patioId: number,
  dataHoraEntrada: string,
  signal?: AbortSignal,
): Promise<TabelaAntecipado> {
  const { data } = await api.get<unknown>(`/patio/${patioId}/tabela-preco`, { signal });
  return fromTabelaAntecipado(data, dataHoraEntrada);
}

// Lança o valor no caixa. [A CONFIRMAR com o back] corpo da resposta e erros: só o status 2xx importa.
export async function registrarPagamentoAntecipado(patioId: number, payload: PagamentoAntecipadoPayload): Promise<void> {
  await api.post(`/patio/${patioId}/pagamento-antecipado`, payload);
}
