import { describe, expect, it } from "vitest";
import { TIPO_CATEGORIA, type PrecoRegraView, type PrecoView } from "@/types/preco";
import { detectarConflitos } from "./conflitos";

const AGORA = new Date(2026, 9, 17, 12, 0, 0);

function regra(diaSemana: number, horaInicio: string | null = null, horaFim: string | null = null, ativo = true): PrecoRegraView {
  return { diaSemana, horaInicio, horaFim, dataInicio: null, dataFim: null, ativo };
}

function preco(id: number, regras: PrecoRegraView[], extra: Partial<PrecoView> = {}): PrecoView {
  return {
    rotatividadeId: id,
    empresaConveniadaId: null,
    descricao: `Tabela ${id}`,
    tipoRegra: 1,
    inicioVigencia: "2026-06-06T00:00:00",
    fimVigencia: null,
    toleranciaEntradaMinutos: 0,
    toleranciaAlteracaoFaixaMinutos: 0,
    periodoDiaria: 720,
    valorDiaria: 0,
    valorAdicionalDiaria: 0,
    ativo: true,
    regras,
    faixas: [],
    categorias: [TIPO_CATEGORIA.Todas],
    ...extra,
  };
}

describe("detectarConflitos", () => {
  it("acusa o dia em que duas tabelas Padrão vigentes se sobrepõem", () => {
    const a = preco(1, [regra(1), regra(7)]);
    const b = preco(2, [regra(2), regra(7)]);

    const { diasPorTabela, conflitos } = detectarConflitos([a, b], AGORA);

    expect(conflitos).toEqual([{ dia: 7, ids: [1, 2] }]);
    expect([...(diasPorTabela.get(1) ?? [])]).toEqual([7]);
    expect([...(diasPorTabela.get(2) ?? [])]).toEqual([7]);
  });

  it("não acusa horários do mesmo dia que não se sobrepõem", () => {
    const a = preco(1, [regra(2, "06:00", "12:00")]);
    const b = preco(2, [regra(2, "12:00", "18:00")]);

    expect(detectarConflitos([a, b], AGORA).conflitos).toEqual([]);
  });

  it("acusa horários que se sobrepõem em parte", () => {
    const a = preco(1, [regra(2, "06:00", "13:00")]);
    const b = preco(2, [regra(2, "12:00", "18:00")]);

    expect(detectarConflitos([a, b], AGORA).conflitos).toEqual([{ dia: 2, ids: [1, 2] }]);
  });

  it("não acusa categorias diferentes", () => {
    const a = preco(1, [regra(2)], { categorias: [TIPO_CATEGORIA.Moto] });
    const b = preco(2, [regra(2)], { categorias: [TIPO_CATEGORIA.CarroMedio] });

    expect(detectarConflitos([a, b], AGORA).conflitos).toEqual([]);
  });

  it("'Todas' conflita com qualquer categoria", () => {
    const a = preco(1, [regra(2)], { categorias: [TIPO_CATEGORIA.Todas] });
    const b = preco(2, [regra(2)], { categorias: [TIPO_CATEGORIA.Moto] });

    expect(detectarConflitos([a, b], AGORA).conflitos).toEqual([{ dia: 2, ids: [1, 2] }]);
  });

  it("ignora tabelas que não são Padrão vigentes e regras inativas", () => {
    const base = preco(1, [regra(2)]);
    const convenio = preco(2, [regra(2)], { tipoRegra: 2 });
    const encerrada = preco(3, [regra(2)], { fimVigencia: "2026-08-31T00:00:00" });
    const agendada = preco(4, [regra(2)], { inicioVigencia: "2026-12-01T00:00:00" });
    const regraInativa = preco(5, [regra(2, null, null, false)]);

    expect(detectarConflitos([base, convenio, encerrada, agendada, regraInativa], AGORA).conflitos).toEqual([]);
  });
});
