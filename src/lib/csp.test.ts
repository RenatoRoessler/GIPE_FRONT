import { describe, expect, it } from "vitest";
import { gerarNonce, montarCsp, origemDaApi } from "./csp";

const base = { nonce: "abc123", apiOrigin: "https://api.exemplo.com", isDev: false };

describe("montarCsp", () => {
  it("em produção, script só com nonce e sem unsafe-inline nem unsafe-eval", () => {
    const script = montarCsp(base).split("; ").find((diretiva) => diretiva.startsWith("script-src"));

    expect(script).toContain("'nonce-abc123'");
    expect(script).toContain("'strict-dynamic'");
    expect(script).not.toContain("'unsafe-inline'");
    expect(script).not.toContain("'unsafe-eval'");
    expect(script).toContain("'wasm-unsafe-eval'");
  });

  it("em desenvolvimento libera unsafe-eval e a conexão local", () => {
    const csp = montarCsp({ ...base, isDev: true });

    expect(csp).toContain("'unsafe-eval'");
    expect(csp).toContain("ws: http:");
  });

  it("só a API e o ViaCEP são origens externas de conexão", () => {
    expect(montarCsp(base)).toContain("connect-src 'self' https://api.exemplo.com https://viacep.com.br;");
    expect(montarCsp({ ...base, apiOrigin: "" })).toContain("connect-src 'self' https://viacep.com.br;");
  });

  it("mantém as proteções de framing, objetos e base", () => {
    const csp = montarCsp(base);

    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
  });
});

describe("gerarNonce", () => {
  it("gera um valor diferente a cada requisição", () => {
    expect(gerarNonce()).not.toBe(gerarNonce());
  });
});

describe("origemDaApi", () => {
  it("devolve a origem da URL e vazio quando ausente ou inválida", () => {
    expect(origemDaApi("https://api.exemplo.com/v1")).toBe("https://api.exemplo.com");
    expect(origemDaApi(undefined)).toBe("");
    expect(origemDaApi("não é url")).toBe("");
  });
});
