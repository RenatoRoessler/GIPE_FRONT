import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithTheme } from "@/test/render";
import { GorjetaPixTela } from "./GorjetaPixTela";

describe("GorjetaPixTela", () => {
  it("mostra o operador, a placa do recibo, o valor e o código", () => {
    renderWithTheme(
      <GorjetaPixTela
        operador="Marcos"
        placa="SUX7J06"
        pedido={{ status: 1, valor: 2, cobreAte: null, copiaECola: "000201", expiraEm: "2026-12-12T10:30:00", idPix: null }}
        agoraServidorMs={new Date("2026-12-12T10:00:00").getTime()}
        gerando={false}
        erroAoGerar={null}
        consultaFalhando={false}
        onVoltar={() => {}}
        onGerarNovo={() => {}}
      />,
    );
    expect(screen.getByRole("heading", { name: "Gorjeta por Pix" })).toBeInTheDocument();
    expect(screen.getByText("Para Marcos")).toBeInTheDocument();
    expect(screen.getByText("SUX7J06")).toBeInTheDocument();
    expect(screen.getByText(/R\$\s*2,00/)).toBeInTheDocument();
    expect(screen.getByTestId("pix-copia-cola")).toHaveTextContent("000201");
    expect(screen.getByRole("button", { name: "Voltar ao recibo" })).toBeInTheDocument();
  });
});
