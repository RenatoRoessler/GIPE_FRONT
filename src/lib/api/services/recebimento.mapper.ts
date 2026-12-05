import { PROVEDOR, type ConexaoRecebimento, type Provedor } from "@/types/recebimento";

// [A CONFIRMAR] O Swagger não traz o formato da resposta: o provedor é aceito como número, nome ou objeto com `provedor`.
function toProvedor(valor: unknown): Provedor | null {
  const bruto = typeof valor === "object" && valor !== null ? (valor as { provedor?: unknown }).provedor : valor;
  const texto = String(bruto).toLowerCase();
  const achado = Object.entries(PROVEDOR).find(([nome, codigo]) => texto === String(codigo) || texto === nome.toLowerCase());
  return achado ? achado[1] : null;
}

export function fromConexaoResponse(dto: { conectado?: unknown; provedoresDisponiveis?: unknown } | null | undefined): ConexaoRecebimento {
  const lista = Array.isArray(dto?.provedoresDisponiveis) ? dto.provedoresDisponiveis : [];
  return {
    conectado: dto?.conectado === true,
    provedoresDisponiveis: lista.map(toProvedor).filter((provedor) => provedor !== null),
  };
}
