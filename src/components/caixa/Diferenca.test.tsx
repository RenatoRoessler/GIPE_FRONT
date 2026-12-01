import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithTheme } from "@/test/render";
import { Diferenca } from "./Diferenca";

describe("Diferenca", () => {
  it("diz Sobra e Falta em texto, com o valor", () => {
    const { rerender } = renderWithTheme(<Diferenca value={12.5} />);
    expect(screen.getByText("Sobra")).toBeInTheDocument();
    rerender(<Diferenca value={-3} />);
    expect(screen.getByText("Falta")).toBeInTheDocument();
  });

  it("diz Sem diferença quando é zero", () => {
    renderWithTheme(<Diferenca value={0} />);
    expect(screen.getByText("Sem diferença")).toBeInTheDocument();
  });

  it("sem conferência mostra traço por padrão e o texto pedido quando informado", () => {
    const { rerender } = renderWithTheme(<Diferenca value={null} />);
    expect(screen.getByText("—")).toBeInTheDocument();
    rerender(<Diferenca value={null} semConferencia="Sem conferência" />);
    expect(screen.getByText("Sem conferência")).toBeInTheDocument();
  });
});
