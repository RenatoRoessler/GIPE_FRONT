import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithTheme } from "@/test/render";
import { ContaDoValor } from "./ContaDoValor";

describe("ContaDoValor", () => {
  it("mostra o devido e o abatimento do pago antecipado", () => {
    renderWithTheme(
      <ContaDoValor
        linhas={[
          { rotulo: "Permanência", valor: 10 },
          { rotulo: "Pago antecipado", valor: 5, desconto: true },
        ]}
      />,
    );
    const lista = screen.getByLabelText("Como o valor foi calculado");
    expect(within(lista).getByText("Permanência").nextElementSibling).toHaveTextContent(/R\$\s*10,00/);
    const abatido = within(lista).getByText("Pago antecipado").nextElementSibling;
    expect(abatido).toHaveTextContent(/menos\s*−?\s*R\$\s*5,00/);
  });

  it("com serviços, mostra uma linha para cada parte", () => {
    renderWithTheme(
      <ContaDoValor
        linhas={[
          { rotulo: "Permanência", valor: 10 },
          { rotulo: "Serviços", valor: 20 },
          { rotulo: "Pago antecipado", valor: 5, desconto: true },
        ]}
      />,
    );
    expect(screen.getByText("Serviços")).toBeInTheDocument();
    expect(screen.getAllByRole("term")).toHaveLength(3);
  });

  it("só o abatimento tem sinal de menos", () => {
    renderWithTheme(<ContaDoValor linhas={[{ rotulo: "Permanência", valor: 10 }]} />);
    expect(screen.queryByText(/menos/)).not.toBeInTheDocument();
  });
});
