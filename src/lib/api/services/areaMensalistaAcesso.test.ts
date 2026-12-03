import { beforeEach, describe, expect, it, vi } from "vitest";
import { lerAccessToken, lerRefreshToken, salvarSessao } from "@/lib/mensalistaSessao";
import { apiMensalista, apiPublica } from "../clientMensalista";
import * as acesso from "./areaMensalistaAcesso";

vi.mock("../clientMensalista", () => ({
  apiMensalista: { get: vi.fn(), post: vi.fn() },
  apiPublica: { get: vi.fn(), post: vi.fn() },
}));

const sessao = { accessToken: "a", refreshToken: "r" };

describe("serviços de acesso do mensalista", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    sessionStorage.clear();
    localStorage.clear();
    vi.mocked(apiPublica.post).mockResolvedValue({ data: sessao });
    vi.mocked(apiPublica.get).mockResolvedValue({ data: { nome: "Carlos", possuiSenha: true } });
    vi.mocked(apiMensalista.post).mockResolvedValue({ data: {} });
    vi.mocked(apiMensalista.get).mockResolvedValue({ data: { nome: "Carlos", documentoMascarado: "***" } });
  });

  it("login envia o documento sem máscara e guarda o token do aparelho só com manter conectado", async () => {
    await acesso.entrar("529.982.247-25", "segredo123", true);
    expect(apiPublica.post).toHaveBeenCalledWith("/mensalista-area/login", { documento: "52998224725", senha: "segredo123", manterConectado: true });
    expect(lerRefreshToken()).toBe("r");

    await acesso.entrar("52998224725", "segredo123", false);
    expect(lerAccessToken()).toBe("a");
    expect(lerRefreshToken()).toBeNull();
  });

  it("criar senha entra no app; sem contrato aceito não guarda sessão", async () => {
    await acesso.criarSenha("t", "segredo123");
    expect(apiPublica.post).toHaveBeenCalledWith("/mensalista-area/acesso/criar-senha", { token: "t", senha: "segredo123", manterConectado: true });
    expect(lerAccessToken()).toBe("a");

    vi.mocked(apiPublica.post).mockResolvedValue({ data: { authenticated: false } });
    expect((await acesso.criarSenha("t", "segredo123")).autenticado).toBe(false);
    expect(lerAccessToken()).toBeNull();
  });

  it("consulta o link, esqueci, redefinir, trocar e conta usam as rotas certas", async () => {
    expect(await acesso.consultarAcesso("t")).toMatchObject({ nome: "Carlos", possuiSenha: true });
    expect(apiPublica.get).toHaveBeenCalledWith("/mensalista-area/acesso", { params: { token: "t" } });

    await acesso.esqueciSenha("529.982.247-25");
    expect(apiPublica.post).toHaveBeenCalledWith("/mensalista-area/senha/esqueci", { documento: "52998224725" });

    salvarSessao("a", "r");
    await acesso.redefinirSenha("t", "nova12345");
    expect(apiPublica.post).toHaveBeenCalledWith("/mensalista-area/senha/redefinir", { token: "t", senha: "nova12345" });
    expect(lerRefreshToken()).toBeNull();

    await acesso.trocarSenha("velha", "nova12345");
    expect(apiMensalista.post).toHaveBeenCalledWith("/mensalista-area/senha/trocar", { senhaAtual: "velha", novaSenha: "nova12345" });

    expect(await acesso.consultarConta()).toMatchObject({ nome: "Carlos", documentoMascarado: "***" });
    expect(apiMensalista.get).toHaveBeenCalledWith("/mensalista-area/eu");
  });

  it("sair apaga a sessão local mesmo que o servidor falhe", async () => {
    salvarSessao("a", "r");
    vi.mocked(apiMensalista.post).mockRejectedValue(new Error("rede"));

    await expect(acesso.sair()).rejects.toThrow("rede");

    expect(lerAccessToken()).toBeNull();
    expect(lerRefreshToken()).toBeNull();
  });
});
