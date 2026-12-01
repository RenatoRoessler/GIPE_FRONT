import type { InternalAxiosRequestConfig } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({ getToken: vi.fn(), clearToken: vi.fn() }));

import { clearToken, getToken } from "@/lib/auth";
import { api } from "./client";
import { reiniciarSessaoExpirada } from "./sessaoExpirada";

// Devolve os cabeçalhos que a chamada levaria, sem tocar na rede.
async function cabecalhos(headers?: Record<string, string>) {
  let enviado: InternalAxiosRequestConfig | undefined;
  await api.post("/x", {}, {
    headers,
    adapter: async (config) => {
      enviado = config;
      return { data: {}, status: 200, statusText: "OK", headers: {}, config };
    },
  });
  return enviado!.headers;
}

const replace = vi.fn();

beforeEach(() => {
  vi.mocked(getToken).mockReset();
  vi.mocked(clearToken).mockReset();
  replace.mockReset();
  reiniciarSessaoExpirada();
  vi.stubGlobal("location", { ...window.location, replace });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

// Faz uma chamada que a API recusa com 401, sem tocar na rede.
function chamarComStatus(status: number, headers?: Record<string, string>) {
  return api
    .get("/x", {
      headers,
      adapter: async (config) => {
        throw Object.assign(new Error("recusado"), {
          isAxiosError: true,
          config,
          response: { status, data: {}, headers: {}, config, statusText: "" },
        });
      },
    })
    .catch((erro: unknown) => erro);
}

describe("interceptor de autenticação", () => {
  it("envia o token da sessão quando a chamada não define o seu", async () => {
    vi.mocked(getToken).mockReturnValue("sessao");
    expect((await cabecalhos()).get("Authorization")).toBe("Bearer sessao");
  });

  it("não envia Authorization sem sessão", async () => {
    vi.mocked(getToken).mockReturnValue(null);
    expect((await cabecalhos()).has("Authorization")).toBe(false);
  });

  it("um Authorization definido na chamada vale mais que o da sessão", async () => {
    vi.mocked(getToken).mockReturnValue("sessao-antiga");
    expect((await cabecalhos({ Authorization: "Bearer troca" })).get("Authorization")).toBe("Bearer troca");
  });

  it("sem sessão, o Authorization da chamada segue", async () => {
    vi.mocked(getToken).mockReturnValue(null);
    expect((await cabecalhos({ Authorization: "Bearer troca" })).get("Authorization")).toBe("Bearer troca");
  });
});

describe("sessão expirada", () => {
  it("401 com o token da sessão encerra a sessão e leva ao login com aviso", async () => {
    vi.mocked(getToken).mockReturnValue("sessao");
    const erro = await chamarComStatus(401);

    expect(erro).toMatchObject({ kind: "unauthorized" });
    expect(clearToken).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith("/login?sessao=expirada");
  });

  it("várias chamadas com 401 ao mesmo tempo redirecionam uma vez só", async () => {
    vi.mocked(getToken).mockReturnValue("sessao");
    await Promise.all([chamarComStatus(401), chamarComStatus(401), chamarComStatus(401)]);

    expect(replace).toHaveBeenCalledTimes(1);
  });

  it("401 com token avulso (primeiro acesso) não mexe na sessão", async () => {
    vi.mocked(getToken).mockReturnValue("sessao");
    await chamarComStatus(401, { Authorization: "Bearer troca" });

    expect(clearToken).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });

  it("401 sem sessão (credencial errada no login) não redireciona", async () => {
    vi.mocked(getToken).mockReturnValue(null);
    await chamarComStatus(401);

    expect(replace).not.toHaveBeenCalled();
  });

  it("outros erros não encerram a sessão", async () => {
    vi.mocked(getToken).mockReturnValue("sessao");
    await chamarComStatus(403);
    await chamarComStatus(500);

    expect(clearToken).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });
});
