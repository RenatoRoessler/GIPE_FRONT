import { describe, expect, it } from "vitest";
import { caminhoDoRecibo, desfechoDaSituacao, estaOcioso, intervaloDaSituacao } from "./situacaoSaida";

describe("intervaloDaSituacao", () => {
  it.each([
    [0, 5_000],
    [119_999, 5_000],
    [120_000, 15_000],
    [299_999, 15_000],
    [300_000, 30_000],
    [3_600_000, 30_000],
  ])("com %i ms decorridos espera %i ms", (decorrido, esperado) => {
    expect(intervaloDaSituacao(decorrido)).toBe(esperado);
  });
});

describe("estaOcioso", () => {
  it("só considera ocioso a partir de 10 minutos sem interação", () => {
    expect(estaOcioso(599_999, 0)).toBe(false);
    expect(estaOcioso(600_000, 0)).toBe(true);
  });
});

describe("desfechoDaSituacao", () => {
  it("veículo no pátio não tem desfecho", () => {
    expect(desfechoDaSituacao({ situacao: 1, tokenRecibo: "ABCD1234", dataHoraSaida: null })).toBeNull();
  });

  it("saída com valor leva ao recibo", () => {
    expect(desfechoDaSituacao({ situacao: 2, tokenRecibo: "ABCD1234", dataHoraSaida: "2026-11-29T13:26:00" })).toEqual({
      tipo: "recibo",
      tokenRecibo: "ABCD1234",
    });
  });

  it("saída sem valor traz o horário da saída", () => {
    expect(desfechoDaSituacao({ situacao: 2, tokenRecibo: null, dataHoraSaida: "2026-11-29T13:26:00" })).toEqual({
      tipo: "sem-valor",
      dataHoraSaida: "2026-11-29T13:26:00",
    });
  });

  it.each(["abc", "ab/cd", "../x", "A".repeat(33)])("ignora código de recibo fora do formato (%s)", (tokenRecibo) => {
    expect(desfechoDaSituacao({ situacao: 2, tokenRecibo, dataHoraSaida: null })).toBeNull();
  });
});

describe("caminhoDoRecibo", () => {
  it("aponta para a rota pública do recibo", () => {
    expect(caminhoDoRecibo("ABCD1234")).toBe("/recibo/ABCD1234");
  });
});
