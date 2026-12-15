import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithTheme } from "@/test/render";
import { TIPO_CATEGORIA, type PrecoView } from "@/types/preco";
import { PrecoCartao } from "./PrecoCartao";

const AGORA = new Date(2026, 11, 15, 10, 0, 0);

function preco(extra: Partial<PrecoView> = {}): PrecoView {
  return {
    rotatividadeId: 3,
    empresaConveniadaId: null,
    descricao: "Final de Semana",
    tipoRegra: 1,
    inicioVigencia: "2026-11-07T00:00:00",
    fimVigencia: null,
    toleranciaEntradaMinutos: 0,
    toleranciaAlteracaoFaixaMinutos: 0,
    periodoDiaria: 720,
    valorDiaria: 50,
    valorAdicionalDiaria: 0,
    ativo: true,
    regras: [
      { diaSemana: 1, horaInicio: null, horaFim: null, dataInicio: null, dataFim: null, ativo: true },
      { diaSemana: 7, horaInicio: null, horaFim: null, dataInicio: null, dataFim: null, ativo: true },
    ],
    faixas: [{ minutosLimite: 60, valor: 5, percentualConveniada: null }],
    categorias: [TIPO_CATEGORIA.Todas],
    ...extra,
  };
}

describe("PrecoCartao", () => {
  it("mostra nome, tipo, situação, dias, valor e categorias", () => {
    renderWithTheme(<PrecoCartao preco={preco()} agora={AGORA} onAbrir={vi.fn()} />);

    const cartao = screen.getByRole("button");
    expect(cartao).toHaveTextContent("Final de Semana");
    expect(cartao).toHaveTextContent("Padrão");
    expect(cartao).toHaveTextContent("Vigente");
    expect(cartao).toHaveTextContent("R$ 5,00");
    expect(cartao).toHaveTextContent("até 1 h · R$ 50,00 diária");
    expect(cartao).toHaveTextContent("Todas as categorias");
    expect(screen.getByRole("img", { name: "Dias: Domingo, Sábado" })).toBeInTheDocument();
  });

  it("lista as categorias quando não atende todas", () => {
    renderWithTheme(<PrecoCartao preco={preco({ categorias: [TIPO_CATEGORIA.Moto, TIPO_CATEGORIA.CarroMedio] })} agora={AGORA} onAbrir={vi.fn()} />);

    expect(screen.getByRole("button")).toHaveTextContent("MotoCarro médio");
  });

  it("indica os dias em conflito no nome acessível dos dias", () => {
    renderWithTheme(<PrecoCartao preco={preco()} agora={AGORA} diasEmConflito={new Set([7])} onAbrir={vi.fn()} />);

    expect(screen.getByRole("img", { name: "Dias: Domingo, Sábado. Em conflito: Sábado" })).toBeInTheDocument();
  });

  it("tocar abre a tabela pelo id", async () => {
    const onAbrir = vi.fn();
    renderWithTheme(<PrecoCartao preco={preco()} agora={AGORA} onAbrir={onAbrir} />);

    await userEvent.click(screen.getByRole("button"));

    expect(onAbrir).toHaveBeenCalledWith(3);
  });
});
