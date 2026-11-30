import { describe, expect, it } from "vitest";
import type { TurnoFormaPagamento } from "@/types/caixa";
import {
  conferenciaPorGrupo,
  diferencaDoCampo,
  esperadosConferencia,
  totaisConferencia,
  valorFundoEnvio,
  valorOuZero,
} from "./conferenciaAgrupada";

function forma(formaPagamento: number, valorEsperado: number): TurnoFormaPagamento {
  return { formaPagamento, entradas: valorEsperado, saidas: 0, valorEsperado, valorInformado: null, diferenca: null };
}

const dinheiro = forma(1, 320);
const pix = forma(2, 600);
const debito = forma(3, 270.5);
const credito = forma(4, 200);

describe("esperadosConferencia", () => {
  it("separa dinheiro e soma o resto como maquininha", () => {
    const esperados = esperadosConferencia({ valorFundoCaixa: 100, formasPagamento: [dinheiro, pix, debito, credito] });
    expect(esperados).toEqual({ fundo: 100, dinheiro: 320, maquininha: 1070.5 });
  });

  it("inclui boleto e transferência na maquininha e tolera turno sem dinheiro", () => {
    const esperados = esperadosConferencia({ valorFundoCaixa: 0, formasPagamento: [pix, forma(5, 10), forma(6, 5.25)] });
    expect(esperados).toEqual({ fundo: 0, dinheiro: 0, maquininha: 615.25 });
  });
});

describe("conferenciaPorGrupo", () => {
  it("monta o grupo 1 (dinheiro) e o grupo 2 (maquininha) como a API espera", () => {
    expect(conferenciaPorGrupo({ dinheiro: 300, maquininha: 870.5 })).toEqual([
      { grupo: 1, valorInformado: 300 },
      { grupo: 2, valorInformado: 870.5 },
    ]);
  });
});

describe("valorFundoEnvio", () => {
  it("fundo vazio vira null", () => {
    expect(valorFundoEnvio("")).toBeNull();
    expect(valorFundoEnvio("  ")).toBeNull();
  });

  it("envia o fundo de caixa digitado, sem somar o dinheiro", () => {
    expect(valorFundoEnvio("R$ 100,00")).toBe(100);
    expect(valorFundoEnvio("0")).toBe(0);
  });
});

describe("totaisConferencia", () => {
  it("soma dinheiro e maquininha, e o total em caixa inclui o fundo", () => {
    expect(totaisConferencia({ fundo: 100, dinheiro: 320, maquininha: 1070.5 })).toEqual({ totalTurno: 1390.5, totalEmCaixa: 1490.5 });
  });

  it("tudo zero quando nada foi digitado", () => {
    expect(totaisConferencia({ fundo: 0, dinheiro: 0, maquininha: 0 })).toEqual({ totalTurno: 0, totalEmCaixa: 0 });
  });
});

describe("valorOuZero e diferencaDoCampo", () => {
  it("lê a máscara de moeda e trata vazio/inválido como zero", () => {
    expect(valorOuZero("R$ 1.250")).toBe(1250);
    expect(valorOuZero("R$ 12,5")).toBe(12.5);
    expect(valorOuZero("")).toBe(0);
    expect(valorOuZero("abc")).toBe(0);
  });

  it("diferença só existe com o campo preenchido", () => {
    expect(diferencaDoCampo("", 100)).toBeNull();
    expect(diferencaDoCampo("R$ 90,00", 100)).toBe(-10);
    expect(diferencaDoCampo("R$ 100,00", 100)).toBe(0);
    expect(diferencaDoCampo("R$ 105,5", 100)).toBe(5.5);
  });
});
