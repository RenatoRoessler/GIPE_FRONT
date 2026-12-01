import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderWithTheme } from "@/test/render";
import { FORMA_PAGAMENTO, type Movimento } from "@/types/caixa";
import { MovimentoItem } from "./MovimentoItem";

const movimento: Movimento = {
  movimentoId: 1,
  dataHora: "2026-10-12T09:30:00",
  tipo: "sangria",
  valor: 50,
  formaPagamento: FORMA_PAGAMENTO.Dinheiro,
  turnoId: 1,
  usuario: "Beto",
  motivo: "Cofre",
};

describe("MovimentoItem", () => {
  it("fechado mostra tipo, forma, valor e data/hora, sem usuário nem motivo", () => {
    renderWithTheme(<MovimentoItem movimento={movimento} />);
    const botao = screen.getByRole("button");
    expect(botao).toHaveAttribute("aria-expanded", "false");
    expect(botao).toHaveTextContent("Sangria");
    expect(botao).toHaveTextContent("Dinheiro");
    expect(botao).toHaveTextContent("− R$ 50,00");
    expect(botao).toHaveTextContent("12/10/2026");
    expect(screen.queryByText("Beto")).not.toBeInTheDocument();
    expect(screen.queryByText("Cofre")).not.toBeInTheDocument();
  });

  it("ao tocar mostra usuário e motivo, e toca de novo para recolher", async () => {
    renderWithTheme(<MovimentoItem movimento={movimento} />);
    const botao = screen.getByRole("button");

    await userEvent.click(botao);
    expect(botao).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Beto")).toBeInTheDocument();
    expect(screen.getByText("Cofre")).toBeInTheDocument();

    await userEvent.click(botao);
    expect(screen.queryByText("Cofre")).not.toBeInTheDocument();
  });

  it("entrada leva sinal de mais e motivo ausente vira traço", async () => {
    renderWithTheme(<MovimentoItem movimento={{ ...movimento, tipo: "entrada", motivo: null }} />);
    expect(screen.getByRole("button")).toHaveTextContent("+ R$ 50,00");
    await userEvent.click(screen.getByRole("button"));
    expect(screen.getAllByText("—")).toHaveLength(1);
  });
});
