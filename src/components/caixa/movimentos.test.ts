import { describe, expect, it } from "vitest";
import type { Movimento } from "@/types/caixa";
import { agruparPorTurno, somarMovimentos } from "./movimentos";

const mov = (extra: Partial<Movimento>): Movimento => ({
  movimentoId: 1,
  dataHora: "2026-10-12T09:00:00",
  tipo: "entrada",
  valor: 0,
  formaPagamento: 1,
  turnoId: 1,
  usuario: "Ana",
  motivo: null,
  ...extra,
});

describe("somarMovimentos", () => {
  it("separa entradas e trata saída e sangria como saídas", () => {
    expect(
      somarMovimentos([mov({ valor: 100 }), mov({ tipo: "saida", valor: 30 }), mov({ tipo: "sangria", valor: 50 })]),
    ).toEqual({ entradas: 100, saidas: 80 });
  });

  it("ignora valor que não é número e arredonda os centavos", () => {
    expect(somarMovimentos([mov({ valor: 0.1 }), mov({ valor: 0.2 }), mov({ tipo: "saida", valor: Number.NaN })])).toEqual({
      entradas: 0.3,
      saidas: 0,
    });
  });

  it("lista vazia soma zero", () => {
    expect(somarMovimentos([])).toEqual({ entradas: 0, saidas: 0 });
  });
});

describe("agruparPorTurno", () => {
  const turnos = [
    { turnoId: 1, usuario: "Ana", dataHoraInicio: "2026-10-12T08:00:00" },
    { turnoId: 2, usuario: "Beto", dataHoraInicio: "2026-10-12T14:00:00" },
  ];

  it("um turno só vira um grupo", () => {
    const grupos = agruparPorTurno([mov({ movimentoId: 1 }), mov({ movimentoId: 2 })], turnos);
    expect(grupos).toHaveLength(1);
    expect(grupos[0]).toMatchObject({ turnoId: 1, rotulo: "Turno de Ana", continuacao: false });
    expect(grupos[0].itens).toHaveLength(2);
  });

  it("vários turnos viram um grupo cada, na ordem recebida", () => {
    const grupos = agruparPorTurno([mov({ movimentoId: 1 }), mov({ movimentoId: 2, turnoId: 2 }), mov({ movimentoId: 3, turnoId: 2 })], turnos);
    expect(grupos.map((g) => [g.rotulo, g.itens.length])).toEqual([
      ["Turno de Ana", 1],
      ["Turno de Beto", 2],
    ]);
  });

  it("movimento sem turno e turno desconhecido têm rótulo próprio", () => {
    const grupos = agruparPorTurno([mov({ turnoId: null }), mov({ turnoId: 9 })], turnos);
    expect(grupos.map((g) => g.rotulo)).toEqual(["Sem turno", "Turno 9"]);
  });

  it("marca continuação só no primeiro grupo e só se for o mesmo turno da página anterior", () => {
    const itens = [mov({ turnoId: 2 }), mov({ turnoId: 1 })];
    expect(agruparPorTurno(itens, turnos, 2).map((g) => g.continuacao)).toEqual([true, false]);
    expect(agruparPorTurno(itens, turnos, 1).map((g) => g.continuacao)).toEqual([false, false]);
    expect(agruparPorTurno(itens, turnos).map((g) => g.continuacao)).toEqual([false, false]);
  });

  it("lista vazia não gera grupos", () => {
    expect(agruparPorTurno([], turnos)).toEqual([]);
  });
});
