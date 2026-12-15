import { describe, expect, it } from "vitest";
import type { PrecoView } from "@/types/preco";
import { resumoCartao } from "./resumoPreco";

function preco(extra: Partial<PrecoView> = {}): PrecoView {
  return {
    rotatividadeId: 1,
    empresaConveniadaId: null,
    descricao: "Tabela",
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

describe("resumoCartao", () => {
  it("mostra o primeiro degrau (o de menor tempo) e a diária", () => {
    const resumo = resumoCartao(
      preco({
        valorDiaria: 100,
        faixas: [
          { minutosLimite: 120, valor: 25, percentualConveniada: null },
          { minutosLimite: 60, valor: 15, percentualConveniada: null },
        ],
      }),
    );

    expect(resumo.destaque).toBe("R$ 15,00");
    expect(resumo.detalhe).toBe("até 1 h · R$ 100,00 diária");
  });

  it("sem diária, só o degrau", () => {
    const resumo = resumoCartao(preco({ faixas: [{ minutosLimite: 90, valor: 20, percentualConveniada: null }] }));

    expect(resumo).toEqual({ destaque: "R$ 20,00", detalhe: "até 1 h 30 min" });
  });

  it("sem degraus, mostra a diária ou 'Sem valores'", () => {
    expect(resumoCartao(preco({ valorDiaria: 80 }))).toEqual({ destaque: "R$ 80,00 diária", detalhe: null });
    expect(resumoCartao(preco())).toEqual({ destaque: "Sem valores", detalhe: null });
  });

  it("convênio com desconto destaca o maior percentual", () => {
    const resumo = resumoCartao(
      preco({
        tipoRegra: 2,
        faixas: [
          { minutosLimite: 60, valor: 15, percentualConveniada: 20 },
          { minutosLimite: 120, valor: 25, percentualConveniada: 30 },
        ],
      }),
    );

    expect(resumo).toEqual({ destaque: "30% de desconto", detalhe: "R$ 15,00 até 1 h" });
  });
});
