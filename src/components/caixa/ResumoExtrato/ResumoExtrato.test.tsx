import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithTheme } from "@/test/render";
import { FORMA_PAGAMENTO, type CaixaFechado, type Movimento } from "@/types/caixa";
import { ResumoExtrato } from "./ResumoExtrato";

const mov = (extra: Partial<Movimento>): Movimento => ({
  movimentoId: 1,
  dataHora: "2026-10-12T09:00:00",
  tipo: "entrada",
  valor: 100,
  formaPagamento: FORMA_PAGAMENTO.Dinheiro,
  turnoId: 1,
  usuario: "Ana",
  motivo: null,
  ...extra,
});

const caixa: CaixaFechado = {
  caixaId: 12,
  dataHoraAbertura: "2026-10-12T08:00:00",
  dataHoraFechamento: "2026-10-12T18:30:00",
  valorFundoCaixa: 100,
  valorTotalEntrada: 150,
  valorTotalSaida: 30,
  totalDiferenca: 5,
  abriu: "Ana",
  fechou: "Beto",
};

const movimentos = [mov({ valor: 100 }), mov({ valor: 50, formaPagamento: FORMA_PAGAMENTO.Pix }), mov({ tipo: "saida", valor: 30 })];

describe("ResumoExtrato", () => {
  it("mostra período, responsáveis, fundo, entradas, saídas e diferença", () => {
    renderWithTheme(<ResumoExtrato caixa={caixa} movimentos={movimentos} />);
    const resumo = within(screen.getByRole("region", { name: "Resumo do caixa" }));
    expect(resumo.getByText("Aberto em").closest("div")).toHaveTextContent("por Ana");
    expect(resumo.getByText("Fechado em").closest("div")).toHaveTextContent("por Beto");
    expect(resumo.getByText("Fundo de caixa").closest("div")).toHaveTextContent("R$ 100,00");
    expect(resumo.getByText("Entradas").closest("div")).toHaveTextContent("R$ 150,00");
    expect(resumo.getByText("Saídas e retiradas").closest("div")).toHaveTextContent("R$ 30,00");
    expect(resumo.getByText("Diferença do fechamento").closest("div")).toHaveTextContent("Sobra");
  });

  it("mostra o total e a quantidade de entradas por forma de pagamento", () => {
    renderWithTheme(<ResumoExtrato caixa={caixa} movimentos={movimentos} />);
    const formas = within(screen.getByRole("region", { name: "Entradas por forma de pagamento" }));
    const itens = formas.getAllByRole("listitem");
    expect(itens[0]).toHaveTextContent("Dinheiro");
    expect(itens[0]).toHaveTextContent("R$ 100,00");
    expect(itens[0]).toHaveTextContent("1 ticket");
    expect(itens[1]).toHaveTextContent("Pix");
    expect(itens[1]).toHaveTextContent("R$ 50,00");
  });

  it("sem os dados do caixa não inventa período nem diferença, mas mantém totais e formas", () => {
    renderWithTheme(<ResumoExtrato movimentos={movimentos} />);
    expect(screen.queryByText("Aberto em")).not.toBeInTheDocument();
    expect(screen.queryByText("Diferença do fechamento")).not.toBeInTheDocument();
    expect(screen.getByText(/ao abrir o extrato pela lista de caixas anteriores/)).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Entradas por forma de pagamento" })).toBeInTheDocument();
  });

  it("enquanto os movimentos carregam, não mostra totais nem formas", () => {
    renderWithTheme(<ResumoExtrato caixa={caixa} />);
    expect(screen.queryByText("Saídas e retiradas")).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Entradas por forma de pagamento" })).not.toBeInTheDocument();
  });
});
