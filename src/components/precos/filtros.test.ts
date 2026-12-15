import { describe, expect, it } from "vitest";
import type { PrecoView } from "@/types/preco";
import { filtrarPrecos, parseFiltroSituacao, parseFiltroTipo, resolverTipo, tiposDisponiveis } from "./filtros";

const AGORA = new Date(2026, 9, 17, 12, 0, 0);

function preco(id: number, descricao: string, extra: Partial<PrecoView> = {}): PrecoView {
  return {
    rotatividadeId: id,
    empresaConveniadaId: null,
    descricao,
    tipoRegra: 1,
    inicioVigencia: "2026-06-06T00:00:00",
    fimVigencia: null,
    toleranciaEntradaMinutos: 0,
    toleranciaAlteracaoFaixaMinutos: 0,
    periodoDiaria: 720,
    valorDiaria: 0,
    valorAdicionalDiaria: 0,
    ativo: true,
    regras: [],
    faixas: [],
    categorias: [],
    ...extra,
  };
}

const PADRAO = preco(1, "Padrão");
const CONVENIO = preco(2, "Convênio", { tipoRegra: 2 });
const EVENTO_AGENDADO = preco(3, "Show", { tipoRegra: 4, inicioVigencia: "2026-12-19T16:00:00", fimVigencia: "2026-12-19T23:59:00" });
const PADRAO_ENCERRADO = preco(4, "Inverno", { fimVigencia: "2026-08-31T00:00:00" });
const DO_SISTEMA = preco(5, "Do sistema", { tipoRegra: null });
const INATIVA = preco(6, "Inativa", { ativo: false });
const TODAS = [PADRAO, CONVENIO, EVENTO_AGENDADO, PADRAO_ENCERRADO, DO_SISTEMA, INATIVA];

describe("parseFiltroSituacao", () => {
  it("aceita as situações conhecidas e usa vigente no resto", () => {
    expect(parseFiltroSituacao("agendada")).toBe("agendada");
    expect(parseFiltroSituacao("inativa")).toBe("inativa");
    expect(parseFiltroSituacao("todas")).toBe("vigente");
    expect(parseFiltroSituacao(null)).toBe("vigente");
  });
});

describe("parseFiltroTipo", () => {
  it("aceita os tipos conhecidos e devolve nulo no resto", () => {
    expect(parseFiltroTipo("evento")).toBe("evento");
    expect(parseFiltroTipo("outros")).toBe("outros");
    expect(parseFiltroTipo("xpto")).toBeNull();
    expect(parseFiltroTipo(null)).toBeNull();
  });
});

describe("tiposDisponiveis", () => {
  it("conta só os tipos que têm tabela na situação, na ordem dos chips", () => {
    expect(tiposDisponiveis(TODAS, "vigente", AGORA)).toEqual([
      { tipo: "padrao", rotulo: "Padrão", total: 1 },
      { tipo: "convenio", rotulo: "Convênio", total: 1 },
      { tipo: "outros", rotulo: "Outros", total: 1 },
    ]);
    expect(tiposDisponiveis(TODAS, "agendada", AGORA)).toEqual([{ tipo: "evento", rotulo: "Evento", total: 1 }]);
    expect(tiposDisponiveis(TODAS, "encerrada", AGORA)).toEqual([{ tipo: "padrao", rotulo: "Padrão", total: 1 }]);
  });

  it("vem vazio quando nenhuma tabela tem a situação", () => {
    expect(tiposDisponiveis([PADRAO], "agendada", AGORA)).toEqual([]);
  });
});

describe("resolverTipo", () => {
  const disponiveis = tiposDisponiveis(TODAS, "vigente", AGORA);

  it("mantém o tipo desejado quando ele existe", () => {
    expect(resolverTipo("convenio", disponiveis)).toBe("convenio");
  });

  it("passa ao primeiro disponível quando o desejado não existe ou não foi pedido", () => {
    expect(resolverTipo("evento", disponiveis)).toBe("padrao");
    expect(resolverTipo(null, disponiveis)).toBe("padrao");
  });

  it("devolve nulo sem tipos disponíveis", () => {
    expect(resolverTipo("padrao", [])).toBeNull();
  });
});

describe("filtrarPrecos", () => {
  it("filtra por tipo e situação", () => {
    expect(filtrarPrecos(TODAS, { tipo: "padrao", situacao: "vigente" }, AGORA)).toEqual([PADRAO]);
    expect(filtrarPrecos(TODAS, { tipo: "evento", situacao: "agendada" }, AGORA)).toEqual([EVENTO_AGENDADO]);
    expect(filtrarPrecos(TODAS, { tipo: "outros", situacao: "vigente" }, AGORA)).toEqual([DO_SISTEMA]);
  });

  it("sem tipo, devolve todas da situação", () => {
    expect(filtrarPrecos(TODAS, { tipo: null, situacao: "inativa" }, AGORA)).toEqual([INATIVA]);
  });
});
