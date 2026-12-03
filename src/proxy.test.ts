// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { AUTH_COOKIE_NAME } from "@/lib/auth";
import { config, proxy } from "./proxy";

const EMAIL = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress";
const ROLE = "http://schemas.microsoft.com/ws/2008/06/identity/claims/role";

function tokenWith(payload: object) {
  const encode = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
  return `${encode({ alg: "HS256", typ: "JWT" })}.${encode(payload)}.assinatura`;
}

function tokenDoPerfil(role: string | number | undefined) {
  return tokenWith({ [EMAIL]: "a@b.co", ...(role === undefined ? {} : { [ROLE]: role }) });
}

function chamar(caminho: string, comSessao: boolean | string = false) {
  const token = comSessao === true ? "token" : comSessao;
  const headers = token ? { cookie: `${AUTH_COOKIE_NAME}=${token}` } : undefined;
  return proxy(new NextRequest(`http://localhost${caminho}`, { headers }));
}

describe("proxy: rotas públicas", () => {
  it.each([
    "/contrato?t=ABCDE12345",
    "/contrato",
    "/mensalista",
    "/mensalista/contratos/1",
    "/mensalista/criar-senha?t=abc",
    "/comprovante/ABC123",
    "/recibo/ABC123",
    "/ticket/3f2b8c1e-0000-4000-8000-000000000001",
    "/login",
    "/adesao",
    "/recuperar-senha",
    "/alterar-senha",
    "/primeiro-acesso",
  ])("%s abre sem sessão", (caminho) => {
    const resposta = chamar(caminho);
    expect(resposta.headers.get("location")).toBeNull();
  });

  it.each(["/mensalistas", "/", "/contrato-secreto", "/contratos", "/recibos", "/recibo-secreto", "/tickets", "/ticket-secreto"])("%s sem sessão vai para o login", (caminho) => {
    const resposta = chamar(caminho);
    expect(resposta.status).toBe(307);
    expect(resposta.headers.get("location")).toBe("http://localhost/login");
  });

  it("com sessão as rotas públicas continuam abrindo", () => {
    expect(chamar("/login", tokenDoPerfil("1")).headers.get("location")).toBeNull();
  });
});

const ADMINISTRADOR = 1;
const GERENTE = 2;
const MANOBRISTA = 3;
const CAIXA = 4;
const ADMIN_CONVENIADA = 5;
const FINANCEIRO = 8;

describe("proxy: permissão por perfil", () => {
  it.each([
    [MANOBRISTA, "/precos"],
    [MANOBRISTA, "/precos/novo"],
    [MANOBRISTA, "/usuarios"],
    [MANOBRISTA, "/minha-empresa"],
    [MANOBRISTA, "/notas-fiscais"],
    [CAIXA, "/usuarios"],
    [CAIXA, "/precos"],
    [GERENTE, "/minha-empresa"],
    [GERENTE, "/minha-empresa/nova"],
    [CAIXA, "/minha-empresa/nova"],
    [MANOBRISTA, "/minha-empresa/nova"],
    [FINANCEIRO, "/minha-empresa/nova"],
    [GERENTE, "/usuarios"],
    [FINANCEIRO, "/patio"],
    [FINANCEIRO, "/caixa"],
    [FINANCEIRO, "/precos"],
    [ADMIN_CONVENIADA, "/patio"],
    [ADMIN_CONVENIADA, "/usuarios"],
    [ADMIN_CONVENIADA, "/dashboard"],
  ])("perfil %i em %s vai para o acesso negado", (perfil, caminho) => {
    const resposta = chamar(caminho, tokenDoPerfil(String(perfil)));
    expect(resposta.status).toBe(307);
    expect(resposta.headers.get("location")).toBe("http://localhost/acesso-negado");
  });

  it.each([
    [ADMINISTRADOR, "/precos"],
    [ADMINISTRADOR, "/usuarios"],
    [ADMINISTRADOR, "/minha-empresa"],
    [ADMINISTRADOR, "/minha-empresa/nova"],
    [GERENTE, "/precos/novo"],
    [GERENTE, "/notas-fiscais"],
    [CAIXA, "/caixa"],
    [CAIXA, "/patio"],
    [MANOBRISTA, "/patio"],
    [MANOBRISTA, "/caixa"],
    [FINANCEIRO, "/notas-fiscais"],
  ])("perfil %i em %s passa", (perfil, caminho) => {
    expect(chamar(caminho, tokenDoPerfil(String(perfil))).headers.get("location")).toBeNull();
  });

  it.each([
    [MANOBRISTA, "/caixa/historico"],
    [MANOBRISTA, "/caixa/historico/12"],
    [CAIXA, "/caixa/historico"],
    [CAIXA, "/caixa/historico/12"],
    [FINANCEIRO, "/caixa/historico"],
  ])("perfil %i em %s não chega ao histórico de caixas", (perfil, caminho) => {
    const resposta = chamar(caminho, tokenDoPerfil(String(perfil)));
    expect(resposta.headers.get("location")).toBe("http://localhost/acesso-negado");
  });

  it.each([
    [ADMINISTRADOR, "/caixa/historico"],
    [ADMINISTRADOR, "/caixa/historico/12"],
    [GERENTE, "/caixa/historico"],
    [GERENTE, "/caixa/historico/12"],
    [CAIXA, "/caixa"],
    [MANOBRISTA, "/caixa"],
  ])("perfil %i em %s passa", (perfil, caminho) => {
    expect(chamar(caminho, tokenDoPerfil(String(perfil))).headers.get("location")).toBeNull();
  });

  it("a role pelo nome também vale", () => {
    expect(chamar("/precos", tokenDoPerfil("Gerente")).headers.get("location")).toBeNull();
    expect(chamar("/precos", tokenDoPerfil("Caixa")).headers.get("location")).toBe("http://localhost/acesso-negado");
  });

  it.each(["/acesso-negado", "/usuario/editar"])("%s abre para qualquer perfil", (caminho) => {
    for (const perfil of [ADMINISTRADOR, MANOBRISTA, FINANCEIRO]) {
      expect(chamar(caminho, tokenDoPerfil(String(perfil))).headers.get("location")).toBeNull();
    }
  });

  it("a Visão Geral (/dashboard) é só do Administrador: os demais perfis vão ao acesso negado", () => {
    expect(chamar("/dashboard", tokenDoPerfil(String(ADMINISTRADOR))).headers.get("location")).toBeNull();
    for (const perfil of [MANOBRISTA, FINANCEIRO]) {
      expect(chamar("/dashboard", tokenDoPerfil(String(perfil))).headers.get("location")).toBe("http://localhost/acesso-negado");
    }
  });

  it("token ilegível ou sem role conhecida não acessa nenhuma área, só as rotas livres", () => {
    for (const token of ["token", tokenDoPerfil(undefined), tokenDoPerfil("99"), tokenDoPerfil("Auditor")]) {
      expect(chamar("/precos", token).headers.get("location")).toBe("http://localhost/acesso-negado");
      expect(chamar("/patio", token).headers.get("location")).toBe("http://localhost/acesso-negado");
      expect(chamar("/dashboard", token).headers.get("location")).toBe("http://localhost/acesso-negado");
      expect(chamar("/acesso-negado", token).headers.get("location")).toBeNull();
      expect(chamar("/usuario", token).headers.get("location")).toBeNull();
    }
  });

  it("a requisição de navegação do cliente (RSC) também é barrada", () => {
    const request = new NextRequest("http://localhost/precos?_rsc=abc", {
      headers: { cookie: `${AUTH_COOKIE_NAME}=${tokenDoPerfil("3")}`, rsc: "1" },
    });
    expect(proxy(request).headers.get("location")).toBe("http://localhost/acesso-negado");
  });
});

describe("proxy: arquivos que o navegador busca sem cookie", () => {
  // O matcher decide por quais caminhos o proxy roda; o que ele exclui nunca é redirecionado ao login.
  const passaPeloProxy = (caminho: string) => new RegExp(`^${config.matcher[0]}$`).test(caminho);

  it.each(["/manifest.webmanifest", "/sw.js", "/offline.html", "/icon.svg", "/icon.png", "/favicon.ico", "/icons/icon-192.png", "/icons/apple-touch-icon.png", "/ocr/modelos/placa.onnx", "/legal/termos-de-uso.html", "/legal/politica-de-privacidade.html"])(
    "%s não passa pelo proxy",
    (caminho) => {
      expect(passaPeloProxy(caminho)).toBe(false);
    },
  );

  it.each(["/", "/login", "/dashboard", "/comprovante/227SUSYV"])("%s passa pelo proxy", (caminho) => {
    expect(passaPeloProxy(caminho)).toBe(true);
  });
});

const LAVADOR = 9;

describe("proxy: Serviços (fila e catálogo)", () => {
  it.each([ADMINISTRADOR, GERENTE])("perfil %i em /servicos vai ao catálogo, com ou sem ?aba=", (perfil) => {
    for (const caminho of ["/servicos", "/servicos?aba=catalogo", "/servicos?aba=fila"]) {
      const resposta = chamar(caminho, tokenDoPerfil(String(perfil)));
      expect(resposta.status).toBe(307);
      expect(resposta.headers.get("location")).toBe("http://localhost/servicos/catalogo");
    }
  });

  it("mantém a seleção válida do endereço antigo e descarta a inválida", () => {
    const token = tokenDoPerfil(String(GERENTE));
    expect(chamar("/servicos?aba=catalogo&servico=7", token).headers.get("location")).toBe("http://localhost/servicos/catalogo?servico=7");
    expect(chamar("/servicos?aba=catalogo&servico=abc", token).headers.get("location")).toBe("http://localhost/servicos/catalogo");
  });

  it.each([CAIXA, MANOBRISTA, LAVADOR])("perfil %i abre a fila em /servicos, mesmo com ?aba=catalogo", (perfil) => {
    const token = tokenDoPerfil(String(perfil));
    expect(chamar("/servicos", token).headers.get("location")).toBeNull();
    expect(chamar("/servicos?aba=catalogo&servico=7", token).headers.get("location")).toBeNull();
  });

  it.each([ADMINISTRADOR, GERENTE])("perfil %i abre /servicos/catalogo", (perfil) => {
    const token = tokenDoPerfil(String(perfil));
    expect(chamar("/servicos/catalogo", token).headers.get("location")).toBeNull();
    expect(chamar("/servicos/catalogo?servico=7", token).headers.get("location")).toBeNull();
  });

  it.each([CAIXA, MANOBRISTA, LAVADOR, FINANCEIRO])("perfil %i em /servicos/catalogo vai ao acesso negado", (perfil) => {
    const resposta = chamar("/servicos/catalogo", tokenDoPerfil(String(perfil)));
    expect(resposta.status).toBe(307);
    expect(resposta.headers.get("location")).toBe("http://localhost/acesso-negado");
  });

  it("Financeiro e conveniada não têm fila nem catálogo: vão ao acesso negado, sem redirecionar ao catálogo", () => {
    for (const perfil of [FINANCEIRO, ADMIN_CONVENIADA]) {
      for (const caminho of ["/servicos", "/servicos/catalogo"]) {
        expect(chamar(caminho, tokenDoPerfil(String(perfil))).headers.get("location")).toBe("http://localhost/acesso-negado");
      }
    }
  });

  it("sem sessão vai ao login, sem passar pelo redirecionamento de Serviços", () => {
    expect(chamar("/servicos").headers.get("location")).toBe("http://localhost/login");
    expect(chamar("/servicos/catalogo").headers.get("location")).toBe("http://localhost/login");
  });
});

describe("proxy: Content-Security-Policy com nonce", () => {
  it("cada requisição recebe uma CSP com nonce próprio, sem unsafe-inline em script", () => {
    const a = chamar("/login").headers.get("content-security-policy") ?? "";
    const b = chamar("/login").headers.get("content-security-policy") ?? "";
    const nonce = (csp: string) => /'nonce-([^']+)'/.exec(csp)?.[1];

    expect(nonce(a)).toBeTruthy();
    expect(nonce(a)).not.toBe(nonce(b));
    expect(a.split("; ").find((d) => d.startsWith("script-src"))).not.toContain("'unsafe-inline'");
  });

  it("a CSP também vale para páginas com sessão, e redirecionamentos não precisam dela", () => {
    expect(chamar("/", tokenDoPerfil("1")).headers.get("content-security-policy")).toContain("'strict-dynamic'");
    expect(chamar("/mensalistas").headers.get("location")).toBe("http://localhost/login");
  });
});
