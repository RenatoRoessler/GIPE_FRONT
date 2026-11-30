import { describe, expect, it } from "vitest";
import type { TurnoFormaPagamento } from "@/types/caixa";
import {
  conferenciaPorForma,
  diferencaDoCampo,
  distribuirMaquininha,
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

describe("distribuirMaquininha", () => {
  it("reparte proporcional ao esperado e a soma bate com o informado", () => {
    const partes = distribuirMaquininha([pix, debito, credito], 1000);
    expect(partes.reduce((soma, parte) => Math.round((soma + parte) * 100) / 100, 0)).toBe(1000);
    expect(partes[0]).toBeGreaterThan(partes[2]);
  });

  it("não perde centavos em divisões que não fecham", () => {
    const partes = distribuirMaquininha([forma(2, 1), forma(3, 1), forma(4, 1)], 0.1);
    expect(partes.reduce((soma, parte) => Math.round((soma + parte) * 100) / 100, 0)).toBe(0.1);
  });

  it("sem esperado, o valor inteiro vai para a primeira forma", () => {
    expect(distribuirMaquininha([forma(2, 0), forma(3, 0)], 50)).toEqual([50, 0]);
  });

  it("informado zero zera todas; sem formas devolve lista vazia", () => {
    expect(distribuirMaquininha([pix, debito], 0)).toEqual([0, 0]);
    expect(distribuirMaquininha([], 10)).toEqual([]);
  });

  it("informado igual ao esperado devolve o esperado de cada forma", () => {
    expect(distribuirMaquininha([pix, debito, credito], 1070.5)).toEqual([600, 270.5, 200]);
  });
});

describe("conferenciaPorForma", () => {
  it("monta uma conferência por forma do turno, mantendo a ordem", () => {
    const resultado = conferenciaPorForma([dinheiro, pix, debito], { dinheiro: 300, maquininha: 870.5 });
    expect(resultado.map((item) => item.formaPagamento)).toEqual([1, 2, 3]);
    expect(resultado[0].valorInformado).toBe(300);
    expect(Math.round((resultado[1].valorInformado + resultado[2].valorInformado) * 100) / 100).toBe(870.5);
  });

  it("turno só com maquininha não inventa dinheiro", () => {
    expect(conferenciaPorForma([pix], { dinheiro: 0, maquininha: 10 })).toEqual([{ formaPagamento: 2, valorInformado: 10 }]);
  });
});

describe("valorFundoEnvio", () => {
  it("fundo vazio vira null nos dois casos", () => {
    expect(valorFundoEnvio("fechamento", "", "50")).toBeNull();
    expect(valorFundoEnvio("passagem", "  ", "50")).toBeNull();
  });

  it("fechamento envia só o fundo contado", () => {
    expect(valorFundoEnvio("fechamento", "R$ 100,00", "R$ 320,00")).toBe(100);
  });

  it("passagem envia fundo + dinheiro, que é o que fica na gaveta", () => {
    expect(valorFundoEnvio("passagem", "R$ 100,00", "R$ 320,50")).toBe(420.5);
    expect(valorFundoEnvio("passagem", "100", "")).toBe(100);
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
