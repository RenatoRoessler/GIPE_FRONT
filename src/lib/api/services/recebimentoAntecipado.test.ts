import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../client", () => ({ api: { get: vi.fn(), post: vi.fn() } }));

import { api } from "../client";
import { ApiError } from "../errors";
import { consultarTabelaAntecipado, registrarPagamentoAntecipado } from "./recebimentoAntecipado";

describe("consultarTabelaAntecipado", () => {
  beforeEach(() => vi.clearAllMocks());

  it("consulta a tabela do pátio e converte as faixas", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: { patioId: 16, faixas: [{ minutosLimite: 60, valor: 5, diaria: false, horaLimiteSaida: "18:20" }] },
    });
    const tabela = await consultarTabelaAntecipado(16, "2026-12-21T17:20:29");
    expect(api.get).toHaveBeenCalledWith("/patio/16/tabela-preco", { signal: undefined });
    expect(tabela.faixas).toEqual([{ minutos: 60, valor: 5, diaria: false, horaLimite: "18:20", proximoDia: false }]);
  });

  it("repassa o sinal de cancelamento", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: {} });
    const controller = new AbortController();
    await consultarTabelaAntecipado(16, "2026-12-21T17:20:29", controller.signal);
    expect(api.get).toHaveBeenCalledWith("/patio/16/tabela-preco", { signal: controller.signal });
  });

  it("deixa o erro da API subir", async () => {
    vi.mocked(api.get).mockRejectedValue(new ApiError("server", "Erro no servidor.", 500));
    await expect(consultarTabelaAntecipado(16, "2026-12-21T17:20:29")).rejects.toBeInstanceOf(ApiError);
  });
});

describe("registrarPagamentoAntecipado", () => {
  beforeEach(() => vi.clearAllMocks());

  it("envia valor e forma de pagamento ao pátio", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: undefined });
    await expect(registrarPagamentoAntecipado(16, { valor: 20, formaPagamento: 1 })).resolves.toBeUndefined();
    expect(api.post).toHaveBeenCalledWith("/patio/16/pagamento-antecipado", { valor: 20, formaPagamento: 1 });
  });

  it("deixa o erro da API subir", async () => {
    vi.mocked(api.post).mockRejectedValue(new ApiError("forbidden", "Sem permissão.", 403));
    await expect(registrarPagamentoAntecipado(16, { valor: 20, formaPagamento: 1 })).rejects.toMatchObject({ kind: "forbidden" });
  });
});
