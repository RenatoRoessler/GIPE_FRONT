import { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { lerAccessToken, lerRefreshToken, salvarSessao } from "@/lib/mensalistaSessao";
import { apiMensalista, apiPublica, EVENTO_SESSAO_ENCERRADA } from "./clientMensalista";

function responder(config: InternalAxiosRequestConfig, status: number, data: unknown = {}) {
  const response = { config, status, statusText: "", headers: {}, data };
  if (status >= 400) return Promise.reject(new AxiosError("falha", undefined, config, null, response));
  return Promise.resolve(response);
}

describe("apiMensalista", () => {
  const renovacoes = vi.fn();

  beforeEach(() => {
    renovacoes.mockReset();
    sessionStorage.clear();
    localStorage.clear();
    salvarSessao("velho", "aparelho-1");
    apiMensalista.defaults.adapter = (config) =>
      responder(config, config.headers.Authorization === "Bearer novo" ? 200 : 401, { ok: true });
  });

  afterEach(() => {
    document.cookie = "gipe_token=; max-age=0";
  });

  it("renova uma só vez para chamadas simultâneas e guarda o novo token do aparelho", async () => {
    apiPublica.defaults.adapter = (config) => {
      renovacoes();
      return responder(config, 200, { accessToken: "novo", refreshToken: "aparelho-2" });
    };

    const respostas = await Promise.all([apiMensalista.get("/a"), apiMensalista.get("/b")]);

    expect(respostas.map((r) => r.status)).toEqual([200, 200]);
    expect(renovacoes).toHaveBeenCalledTimes(1);
    expect(lerRefreshToken()).toBe("aparelho-2");
  });

  it("encerra a sessão quando o token do aparelho não vale mais", async () => {
    apiPublica.defaults.adapter = (config) => responder(config, 401);
    const encerrada = vi.fn();
    window.addEventListener(EVENTO_SESSAO_ENCERRADA, encerrada);

    await expect(apiMensalista.get("/a")).rejects.toMatchObject({ kind: "unauthorized" });

    expect(encerrada).toHaveBeenCalled();
    expect(lerAccessToken()).toBeNull();
    expect(lerRefreshToken()).toBeNull();
    window.removeEventListener(EVENTO_SESSAO_ENCERRADA, encerrada);
  });

  it("mantém a sessão quando a renovação falha por erro do servidor", async () => {
    apiPublica.defaults.adapter = (config) => responder(config, 503);

    await expect(apiMensalista.get("/a")).rejects.toMatchObject({ kind: "server" });

    expect(lerRefreshToken()).toBe("aparelho-1");
  });

  it("não envia o token da sessão interna", async () => {
    document.cookie = "gipe_token=interno";
    sessionStorage.clear();
    localStorage.clear();
    let enviado: unknown = "nada";
    apiMensalista.defaults.adapter = (config) => {
      enviado = config.headers.Authorization;
      return responder(config, 200);
    };

    await apiMensalista.get("/a");

    expect(enviado).toBeUndefined();
  });
});

describe("apiMensalista entre abas", () => {
  it("não renova de novo quando outra aba já trocou o token", async () => {
    sessionStorage.clear();
    localStorage.clear();
    salvarSessao("velho", "aparelho-1");
    const renovacoes = vi.fn();
    apiPublica.defaults.adapter = (config) => {
      renovacoes();
      return responder(config, 200, { accessToken: "outro" });
    };
    apiMensalista.defaults.adapter = (config) => {
      if (config.headers.Authorization === "Bearer novo") return responder(config, 200);
      salvarSessao("novo", "aparelho-2");
      return responder(config, 401);
    };

    await apiMensalista.get("/a");

    expect(renovacoes).not.toHaveBeenCalled();
    expect(lerRefreshToken()).toBe("aparelho-2");
  });
});
