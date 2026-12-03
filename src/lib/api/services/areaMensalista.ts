import type {
  Cobrancas,
  ContratoDetalhe,
  ContratoResumo,
  PatioMensalista,
  PeriodoUtilizacao,
  PixGerado,
  SituacaoPix,
  TextoContrato,
  Utilizacao,
} from "@/types/areaMensalista";
import { apiMensalista } from "../clientMensalista";
import {
  fromCobrancas,
  fromContratos,
  fromDetalhe,
  fromPatio,
  fromPixGerado,
  fromSituacaoPix,
  fromTexto,
  fromUtilizacao,
} from "./areaMensalista.mapper";

const BASE = "/mensalista-area";

async function get<T>(caminho: string, mapear: (data: unknown) => T, params?: Record<string, string>): Promise<T> {
  const { data } = await apiMensalista.get<unknown>(`${BASE}${caminho}`, { params });
  return mapear(data);
}

export const consultarPatio = (): Promise<PatioMensalista> => get("/patio", fromPatio);
export const listarContratos = (): Promise<ContratoResumo[]> => get("/contratos", fromContratos);
export const consultarContrato = (id: number): Promise<ContratoDetalhe> => get(`/contratos/${id}`, fromDetalhe);
export const consultarPatioDoContrato = (id: number): Promise<PatioMensalista> => get(`/contratos/${id}/patio`, fromPatio);
export const consultarTextoContrato = (id: number): Promise<TextoContrato> => get(`/contratos/${id}/contrato`, fromTexto);
export const consultarCobrancas = (): Promise<Cobrancas> => get("/cobrancas", fromCobrancas);
export const consultarUtilizacao = (periodo: PeriodoUtilizacao): Promise<Utilizacao> => get("/utilizacao", fromUtilizacao, { periodo });
export const consultarPix = (id: string): Promise<SituacaoPix> => get(`/pagamento/${encodeURIComponent(id)}`, fromSituacaoPix);

// Com o PIX ainda válido, o back devolve o mesmo.
export async function gerarPix(mensalistaId: number): Promise<PixGerado> {
  const { data } = await apiMensalista.post<unknown>(`${BASE}/contratos/${mensalistaId}/pagamento`);
  return fromPixGerado(data);
}
