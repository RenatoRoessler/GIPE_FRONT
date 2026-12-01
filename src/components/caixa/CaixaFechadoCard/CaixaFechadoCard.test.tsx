import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithTheme } from "@/test/render";
import type { CaixaFechado } from "@/types/caixa";
import { CaixaFechadoCard } from "./CaixaFechadoCard";

const caixa: CaixaFechado = {
  caixaId: 7,
  dataHoraAbertura: "2026-10-12T08:00:00",
  dataHoraFechamento: "2026-10-12T18:30:00",
  valorFundoCaixa: 100,
  valorTotalEntrada: 900,
  valorTotalSaida: 200,
  valorTotalFechamento: 800,
  abriu: "Ana",
  fechou: "Beto",
};

describe("CaixaFechadoCard", () => {
  it("o cartão inteiro é um link para o extrato", () => {
    renderWithTheme(<CaixaFechadoCard caixa={caixa} />);
    const link = screen.getByRole("link", { name: /Ver extrato do caixa aberto em/ });
    expect(link).toHaveAttribute("href", "/caixa/historico/7");
    expect(link).toHaveTextContent("Abriu Ana · Fechou Beto");
    expect(link).toHaveTextContent("Entradas");
    expect(link).toHaveTextContent("Saídas");
  });

  it("diz a diferença em texto", () => {
    renderWithTheme(<CaixaFechadoCard caixa={{ ...caixa, totalDiferenca: -10 }} />);
    expect(screen.getByText("Falta")).toBeInTheDocument();
  });

  it("sem conferência, avisa em texto", () => {
    renderWithTheme(<CaixaFechadoCard caixa={caixa} />);
    expect(screen.getByText("Sem conferência")).toBeInTheDocument();
  });
});
