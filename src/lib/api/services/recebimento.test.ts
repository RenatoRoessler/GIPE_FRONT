import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../client", () => ({ api: { get: vi.fn(), post: vi.fn(), delete: vi.fn() } }));

import { api } from "../client";
import { ApiError } from "../errors";
import { desconectar, getConexao, iniciarConexao } from "./recebimento";

describe("serviço de recebimento", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lê a conexão, aceitando o provedor como número, nome ou objeto", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { conectado: false, provedoresDisponiveis: [1, "PagBank", { provedor: "MercadoPago" }, "outro"] } });
    expect(await getConexao()).toEqual({ conectado: false, provedoresDisponiveis: [1, 2, 1] });
    expect(api.get).toHaveBeenCalledWith("/Recebimento/conexao");
  });

  it("inicia a conexão e devolve o link", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { urlAutorizacao: "https://auth.exemplo/ok" } });
    expect(await iniciarConexao(1)).toBe("https://auth.exemplo/ok");
    expect(api.post).toHaveBeenCalledWith("/Recebimento/conexao/1");
  });

  it("desconecta com o DELETE", async () => {
    vi.mocked(api.delete).mockResolvedValue({});
    await desconectar();
    expect(api.delete).toHaveBeenCalledWith("/Recebimento/conexao");
  });

  it("recusa link que não seja https", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { urlAutorizacao: "javascript:alert(1)" } });
    await expect(iniciarConexao(1)).rejects.toBeInstanceOf(ApiError);
  });
});
