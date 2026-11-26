import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithTheme } from "@/test/render";
import { ContagemValidade } from "./ContagemValidade";

describe("ContagemValidade", () => {
  it("mostra a contagem em minutos e segundos e anuncia só os minutos", () => {
    renderWithTheme(<ContagemValidade segundos={582} />);
    expect(screen.getByText("09:42")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Código vale por mais 10 minutos.");
  });

  it("o anúncio não muda dentro do mesmo minuto", () => {
    const { rerender } = renderWithTheme(<ContagemValidade segundos={582} />);
    const antes = screen.getByRole("status").textContent;
    rerender(<ContagemValidade segundos={575} />);
    expect(screen.getByRole("status").textContent).toBe(antes);
  });

  it("no último minuto diz 'mais 1 minuto' no singular", () => {
    renderWithTheme(<ContagemValidade segundos={45} />);
    expect(screen.getByText("00:45")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Código vale por mais 1 minuto.");
  });

  it("ao zerar, diz que o código expirou", () => {
    renderWithTheme(<ContagemValidade segundos={0} />);
    expect(screen.getAllByText("Código expirado").length).toBeGreaterThan(0);
    expect(screen.queryByText("00:00")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Código expirado.");
  });

  it("sem validade conhecida, trata como expirado", () => {
    renderWithTheme(<ContagemValidade segundos={null} />);
    expect(screen.getByRole("status")).toHaveTextContent("Código expirado.");
  });
});
