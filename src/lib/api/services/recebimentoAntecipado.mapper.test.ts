import { describe, expect, it } from "vitest";
import { fromTabelaAntecipado } from "./recebimentoAntecipado.mapper";

const ENTRADA = "2026-12-21T17:20:29.588121";

const resposta = {
  patioId: 16,
  rotatividadeId: 24,
  rotatividadeDescricao: "teste preço 1",
  toleranciaEntradaMinutos: 0,
  faixas: [
    { minutosLimite: 60, valor: 5.0, diaria: false, horaLimiteSaida: "18:20" },
    { minutosLimite: 120, valor: 10.0, diaria: false, horaLimiteSaida: "19:20" },
    { minutosLimite: 180, valor: 15.0, diaria: false, horaLimiteSaida: "20:20" },
    { minutosLimite: 240, valor: 20.0, diaria: false, horaLimiteSaida: "21:20" },
    { minutosLimite: 300, valor: 25.0, diaria: false, horaLimiteSaida: "22:20" },
    { minutosLimite: 360, valor: 30.0, diaria: false, horaLimiteSaida: "23:20" },
    { minutosLimite: 720, valor: 40.0, diaria: true, horaLimiteSaida: "05:20" },
  ],
};

describe("fromTabelaAntecipado", () => {
  it("converte a resposta real: 7 faixas e a diária no dia seguinte", () => {
    const tabela = fromTabelaAntecipado(resposta, ENTRADA);
    expect(tabela.patioId).toBe(16);
    expect(tabela.descricao).toBe("teste preço 1");
    expect(tabela.faixas).toHaveLength(7);
    expect(tabela.faixas[0]).toEqual({ minutos: 60, valor: 5, diaria: false, horaLimite: "18:20", proximoDia: false });
    expect(tabela.faixas[5]).toMatchObject({ minutos: 360, horaLimite: "23:20", proximoDia: false });
    expect(tabela.faixas[6]).toEqual({ minutos: 720, valor: 40, diaria: true, horaLimite: "05:20", proximoDia: true });
  });

  it("ordena as faixas por minutos", () => {
    const tabela = fromTabelaAntecipado({ faixas: [...resposta.faixas].reverse() }, ENTRADA);
    expect(tabela.faixas.map((faixa) => faixa.minutos)).toEqual([60, 120, 180, 240, 300, 360, 720]);
  });

  it("descarta faixa com valor zero, minutos inválidos ou hora ilegível", () => {
    const tabela = fromTabelaAntecipado(
      {
        faixas: [
          { minutosLimite: 60, valor: 0, diaria: false, horaLimiteSaida: "18:20" },
          { minutosLimite: 0, valor: 5, diaria: false, horaLimiteSaida: "18:20" },
          { minutosLimite: 90, valor: 7, diaria: false, horaLimiteSaida: "amanhã" },
          { minutosLimite: 90, valor: 7, diaria: false, horaLimiteSaida: "25:00" },
          null,
          { minutosLimite: 120, valor: 10, diaria: false, horaLimiteSaida: "19:20" },
        ],
      },
      ENTRADA,
    );
    expect(tabela.faixas).toEqual([{ minutos: 120, valor: 10, diaria: false, horaLimite: "19:20", proximoDia: false }]);
  });

  it("aceita a hora com segundos", () => {
    const tabela = fromTabelaAntecipado({ faixas: [{ minutosLimite: 60, valor: 5, horaLimiteSaida: "18:20:00" }] }, ENTRADA);
    expect(tabela.faixas[0].horaLimite).toBe("18:20");
  });

  it("trata o limite igual à hora da entrada como dia seguinte (24h exatas)", () => {
    const tabela = fromTabelaAntecipado({ faixas: [{ minutosLimite: 1440, valor: 50, diaria: true, horaLimiteSaida: "17:20" }] }, ENTRADA);
    expect(tabela.faixas[0].proximoDia).toBe(true);
  });

  it("lê números em texto", () => {
    const tabela = fromTabelaAntecipado({ faixas: [{ minutosLimite: "60", valor: "5.50", horaLimiteSaida: "18:20" }] }, ENTRADA);
    expect(tabela.faixas[0]).toMatchObject({ minutos: 60, valor: 5.5 });
  });

  it("devolve tabela sem faixas para resposta fora do formato", () => {
    for (const lixo of [null, undefined, "x", 3, [], {}, { faixas: "x" }]) {
      expect(fromTabelaAntecipado(lixo, ENTRADA).faixas).toEqual([]);
    }
  });

  it("não marca dia seguinte quando a hora da entrada é ilegível", () => {
    const tabela = fromTabelaAntecipado(resposta, "sem data");
    expect(tabela.faixas.every((faixa) => !faixa.proximoDia)).toBe(true);
  });
});
