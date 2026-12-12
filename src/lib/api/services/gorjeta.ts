import type { GorjetaEscolhida } from "@/types/veiculo";
import { api } from "../client";
import { ApiError } from "../errors";
import { fromGorjetaEscolhida } from "./gorjeta.mapper";

function emReais(valor: number): number {
  return Math.round(valor * 100) / 100;
}

// Público (sem login): o cliente escolhe a gorjeta pelo código do recibo. Repetir o mesmo valor devolve a mesma gorjeta e o
// mesmo Pix; outro valor, enquanto não paga, gera um Pix novo. 400 (gorjeta desligada, valor ou prazo inválido, Pix que o
// provedor não gerou) sobe como `validation`; 404 vira "recibo não encontrado"; 429 sobe como `rate_limited`.
export async function escolherGorjeta(token: string, valor: number): Promise<GorjetaEscolhida> {
  const valorEmReais = emReais(valor);
  try {
    const { data } = await api.post<unknown>("/Gorjeta/cliente", { token, valor: valorEmReais });
    return fromGorjetaEscolhida(data, valorEmReais);
  } catch (error) {
    if (error instanceof ApiError && error.kind === "not_found") {
      throw new ApiError("not_found", "Recibo não encontrado.", 404);
    }
    throw error;
  }
}
