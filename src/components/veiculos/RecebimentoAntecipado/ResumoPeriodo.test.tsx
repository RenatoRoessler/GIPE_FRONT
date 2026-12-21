import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithTheme } from "@/test/render";
import { ResumoPeriodo } from "./ResumoPeriodo";

describe("ResumoPeriodo", () => {
  it("mostra o período, o valor e até que horas o cliente pode sair", () => {
    renderWithTheme(<ResumoPeriodo faixa={{ minutos: 120, valor: 10, diaria: false, horaLimite: "19:20", proximoDia: false }} />);
    expect(screen.getByText("Até 2 horas")).toBeInTheDocument();
    expect(screen.getByText(/R\$\s10,00/)).toBeInTheDocument();
    expect(screen.getByText("Pode sair até 19:20")).toBeInTheDocument();
  });

  it("na diária que termina no dia seguinte diz de amanhã", () => {
    renderWithTheme(<ResumoPeriodo faixa={{ minutos: 720, valor: 40, diaria: true, horaLimite: "05:20", proximoDia: true }} />);
    expect(screen.getByText("Diária")).toBeInTheDocument();
    expect(screen.getByText("Pode sair até 05:20 de amanhã")).toBeInTheDocument();
  });

  it("anuncia a troca de período aos leitores de tela", () => {
    const { container } = renderWithTheme(
      <ResumoPeriodo faixa={{ minutos: 60, valor: 5, diaria: false, horaLimite: "18:20", proximoDia: false }} />,
    );
    expect(container.querySelector("[aria-live='polite']")).not.toBeNull();
  });
});
