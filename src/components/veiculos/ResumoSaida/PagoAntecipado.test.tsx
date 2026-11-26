import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithTheme } from "@/test/render";
import { PagoAntecipado } from "./PagoAntecipado";

describe("PagoAntecipado", () => {
  it("mostra o valor pago, a forma e a data e hora", () => {
    renderWithTheme(<PagoAntecipado valor={5} forma={2} dataHora="2026-11-26T18:22:04.671161" />);
    const bloco = screen.getByRole("group", { name: "Pagamento antecipado" });
    expect(bloco).toHaveTextContent("Pago antecipadamente");
    expect(bloco).toHaveTextContent(/R\$\s*5,00 · Pix/);
    expect(bloco).toHaveTextContent(/26\/11\/(20)?26/);
    expect(bloco).toHaveTextContent("18:22");
  });

  it("sem data, omite a linha, sem mostrar null", () => {
    const { container } = renderWithTheme(<PagoAntecipado valor={5} forma={2} dataHora={null} />);
    expect(container.querySelector(".data")).toBeNull();
    expect(container).not.toHaveTextContent("null");
    expect(container).not.toHaveTextContent("—");
  });

  it("forma desconhecida ou ausente aparece como outra forma", () => {
    const { rerender } = renderWithTheme(<PagoAntecipado valor={5} forma={99} dataHora={null} />);
    expect(screen.getByText(/Outra forma/)).toBeInTheDocument();
    rerender(<PagoAntecipado valor={5} forma={null} dataHora={null} />);
    expect(screen.getByText(/Outra forma/)).toBeInTheDocument();
  });
});
