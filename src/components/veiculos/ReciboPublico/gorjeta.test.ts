import { describe, expect, it } from "vitest";
import { CONSULTA_FORA_DA_TELA_PIX_MS, CONSULTA_LIMITADA_MS, CONSULTA_TELA_PIX_MS } from "../ComprovantePublico/pagamentoPix";
import {
  gorjetaPaga,
  gorjetaPendente,
  intervaloDeConsultaGorjetaMs,
  mensagemDaFaixa,
  OPCAO_OUTRO,
  opcoesDeValor,
  valorEscolhido,
  valorValido,
} from "./gorjeta";

const faixa = { valorMinimo: 1, valorMaximo: 100 };

describe("opcoesDeValor", () => {
  it("monta um chip por sugestão e fecha com Outro", () => {
    expect(opcoesDeValor([1, 2.5, 5])).toEqual([
      { value: "1", label: "R$ 1" },
      { value: "2.5", label: expect.stringMatching(/R\$\s*2,50/) },
      { value: "5", label: "R$ 5" },
      { value: OPCAO_OUTRO, label: "Outro" },
    ]);
  });
});

describe("valorValido", () => {
  it("aceita os limites, inclusive", () => {
    expect(valorValido("1", 1, 100)).toBe(1);
    expect(valorValido("100", 1, 100)).toBe(100);
  });

  it("lê a vírgula decimal e o ponto de milhar da máscara", () => {
    expect(valorValido("2,5", 1, 100)).toBe(2.5);
    expect(valorValido("1.000", 1, 5000)).toBe(1000);
  });

  it("arredonda para duas casas", () => {
    expect(valorValido("2,345", 1, 100)).toBe(2.35);
  });

  it("recusa vazio, texto, abaixo do mínimo e acima do máximo", () => {
    expect(valorValido("", 1, 100)).toBeNull();
    expect(valorValido("abc", 1, 100)).toBeNull();
    expect(valorValido("0,99", 1, 100)).toBeNull();
    expect(valorValido("100,01", 1, 100)).toBeNull();
  });
});

describe("mensagemDaFaixa", () => {
  it("cita os dois limites", () => {
    expect(mensagemDaFaixa(1, 100)).toMatch(/R\$\s*1,00 e R\$\s*100,00/);
  });
});

describe("valorEscolhido", () => {
  it("é nulo sem escolha", () => {
    expect(valorEscolhido(null, "", faixa)).toBeNull();
  });

  it("usa o valor do chip", () => {
    expect(valorEscolhido("2", "", faixa)).toBe(2);
  });

  it("em Outro, usa o digitado e só se estiver na faixa", () => {
    expect(valorEscolhido(OPCAO_OUTRO, "7,5", faixa)).toBe(7.5);
    expect(valorEscolhido(OPCAO_OUTRO, "500", faixa)).toBeNull();
    expect(valorEscolhido(OPCAO_OUTRO, "", faixa)).toBeNull();
  });
});

describe("intervaloDeConsultaGorjetaMs", () => {
  it("não consulta sem gorjeta pendente", () => {
    expect(intervaloDeConsultaGorjetaMs({ pendente: false, limitado: false, naTelaPix: true })).toBe(false);
  });

  it("é rápido na tela do Pix, mais lento fora dela e o mais lento sob limite", () => {
    expect(intervaloDeConsultaGorjetaMs({ pendente: true, limitado: false, naTelaPix: true })).toBe(CONSULTA_TELA_PIX_MS);
    expect(intervaloDeConsultaGorjetaMs({ pendente: true, limitado: false, naTelaPix: false })).toBe(CONSULTA_FORA_DA_TELA_PIX_MS);
    expect(intervaloDeConsultaGorjetaMs({ pendente: true, limitado: true, naTelaPix: true })).toBe(CONSULTA_LIMITADA_MS);
  });
});

describe("estado da gorjeta", () => {
  const base = { operador: "Marcos", sugestoes: [1], valorMinimo: 1, valorMaximo: 100, disponivel: true, gorjetaId: 1, valor: 2 };
  it("distingue pendente e paga", () => {
    expect(gorjetaPendente({ ...base, status: 1 })).toBe(true);
    expect(gorjetaPaga({ ...base, status: 2 })).toBe(true);
    expect(gorjetaPendente({ ...base, status: 2 })).toBe(false);
    expect(gorjetaPendente(null)).toBe(false);
    expect(gorjetaPaga(undefined)).toBe(false);
  });
});
