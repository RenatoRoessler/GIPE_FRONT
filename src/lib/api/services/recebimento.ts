import type { ConexaoRecebimento, Provedor } from "@/types/recebimento";
import { api } from "../client";
import { ApiError } from "../errors";
import { fromConexaoResponse } from "./recebimento.mapper";

export async function getConexao(): Promise<ConexaoRecebimento> {
  const { data } = await api.get("/Recebimento/conexao");
  return fromConexaoResponse(data);
}

// Devolve o link de autorização do provedor (vale 15 minutos). Só segue para endereço https.
export async function iniciarConexao(provedor: Provedor): Promise<string> {
  const { data } = await api.post<{ urlAutorizacao?: unknown }>(`/Recebimento/conexao/${provedor}`);
  const url = data?.urlAutorizacao;
  if (typeof url !== "string" || !url.startsWith("https://")) {
    throw new ApiError("server");
  }
  return url;
}

// [A CONFIRMAR] Caminho do DELETE: o Swagger estava indisponível quando isto foi escrito.
export async function desconectar(): Promise<void> {
  await api.delete("/Recebimento/conexao");
}
