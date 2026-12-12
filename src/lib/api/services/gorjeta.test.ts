import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../client", () => ({ api: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }));

import { api } from "../client";
import { ApiError } from "../errors";
import { escolherGorjeta } from "./gorjeta";

describe("escolherGorjeta", () => {
  beforeEach(() => vi.clearAllMocks());

  it("envia o código do recibo e o valor em reais com duas casas", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { gorjetaId: 1, pixCopiaCola: "000201", pixExpiracao: "2026-12-12T10:30:00" } });
    const resultado = await escolherGorjeta("ABCD234EFG", 2.499);
    expect(api.post).toHaveBeenCalledWith("/Gorjeta/cliente", { token: "ABCD234EFG", valor: 2.5 });
    expect(resultado.pedido).toMatchObject({ valor: 2.5, copiaECola: "000201" });
  });

  it("devolve pedido nulo quando a empresa não tem conta conectada", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { gorjetaId: 1, pixCopiaCola: null } });
    await expect(escolherGorjeta("ABCD234EFG", 2)).resolves.toEqual({ gorjetaId: 1, pedido: null });
  });

  it("converte 404 em recibo não encontrado", async () => {
    vi.mocked(api.post).mockRejectedValue(new ApiError("not_found", undefined, 404));
    await expect(escolherGorjeta("XXXX", 2)).rejects.toMatchObject({ kind: "not_found", status: 404, message: "Recibo não encontrado." });
  });

  it.each([
    ["validation", 400],
    ["rate_limited", 429],
    ["server", 500],
  ] as const)("propaga %s como está", async (kind, status) => {
    vi.mocked(api.post).mockRejectedValue(new ApiError(kind, undefined, status));
    await expect(escolherGorjeta("ABCD234EFG", 2)).rejects.toMatchObject({ kind });
  });
});
