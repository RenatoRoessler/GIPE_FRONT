import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PrecoView } from "@/types/preco";
import type { UsePrecos } from "./usePrecos";
import { maiorId, useSelecaoPrecos } from "./useSelecaoPrecos";

function preco(id: number): PrecoView {
  return {
    rotatividadeId: id,
    empresaConveniadaId: null,
    descricao: `Tabela ${id}`,
    tipoRegra: 1,
    inicioVigencia: "2020-01-01T00:00:00",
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
  };
}

const abrirSemHistorico = vi.fn();

function estado(extra: { preco?: number | null; salvo?: "criado" | "atualizado" | null } = {}) {
  return { preco: null, salvo: null, abrirSemHistorico, ...extra };
}

function precos(todas: PrecoView[], atualizando = false): UsePrecos {
  return { status: "pronto", todas, atualizando };
}

beforeEach(() => {
  abrirSemHistorico.mockReset();
});

describe("maiorId", () => {
  it("devolve o maior id da lista", () => {
    expect(maiorId([preco(4), preco(12), preco(7)])).toBe(12);
    expect(maiorId([])).toBeNull();
  });
});

describe("useSelecaoPrecos: tabela aberta", () => {
  it("sem tabela no endereço, mostra a lista (nenhuma seleção)", () => {
    const { result } = renderHook(() => useSelecaoPrecos(estado(), precos([preco(1), preco(2)])));
    expect(result.current).toEqual({ selecionada: null, inexistente: false });
  });

  it("enquanto carrega ou na falha, não há seleção", () => {
    const carregando = renderHook(() => useSelecaoPrecos(estado({ preco: 5 }), { status: "carregando" }));
    const erro = renderHook(() => useSelecaoPrecos(estado({ preco: 5 }), { status: "erro", erro: "x", semPermissao: false, refetch: vi.fn() }));
    expect(carregando.result.current).toEqual({ selecionada: null, inexistente: false });
    expect(erro.result.current).toEqual({ selecionada: null, inexistente: false });
  });

  it("encontra a tabela do endereço", () => {
    const { result } = renderHook(() => useSelecaoPrecos(estado({ preco: 30 }), precos([preco(1), preco(30)])));
    expect(result.current.selecionada?.rotatividadeId).toBe(30);
    expect(result.current.inexistente).toBe(false);
  });

  it("tabela do endereço que não existe mais é sinalizada", () => {
    const { result } = renderHook(() => useSelecaoPrecos(estado({ preco: 99 }), precos([preco(1)])));
    expect(result.current).toEqual({ selecionada: null, inexistente: true });
  });
});

describe("useSelecaoPrecos: depois de criar", () => {
  it("abre a de maior id quando a carga terminou de atualizar", () => {
    renderHook(() => useSelecaoPrecos(estado({ salvo: "criado" }), precos([preco(3), preco(8), preco(5)])));
    expect(abrirSemHistorico).toHaveBeenCalledTimes(1);
    expect(abrirSemHistorico).toHaveBeenCalledWith(8);
  });

  it("espera a atualização terminar", () => {
    renderHook(() => useSelecaoPrecos(estado({ salvo: "criado" }), precos([preco(3)], true)));
    expect(abrirSemHistorico).not.toHaveBeenCalled();
  });

  it("não escolhe nada quando só atualizou ou já há tabela aberta", () => {
    renderHook(() => useSelecaoPrecos(estado({ salvo: "atualizado" }), precos([preco(3)])));
    renderHook(() => useSelecaoPrecos(estado({ salvo: "criado", preco: 3 }), precos([preco(3)])));
    expect(abrirSemHistorico).not.toHaveBeenCalled();
  });
});
