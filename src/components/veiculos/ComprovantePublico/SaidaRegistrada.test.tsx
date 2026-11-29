import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithTheme } from "@/test/render";
import { SaidaRegistrada } from "./SaidaRegistrada";

function hoje(hora: string): string {
  const agora = new Date();
  const dia = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, "0")}-${String(agora.getDate()).padStart(2, "0")}`;
  return `${dia}T${hora}`;
}

describe("SaidaRegistrada", () => {
  beforeEach(() => {
    window.scrollTo = vi.fn();
  });

  it("confirma a saída com o horário e explica que não há recibo", () => {
    renderWithTheme(<SaidaRegistrada dataHoraSaida={hoje("13:26:00")} empresa="Empresa de Teste" placa="SUX7J06" />);
    expect(screen.getByRole("heading", { level: 1, name: "Saída registrada" })).toBeInTheDocument();
    expect(screen.getByText(/Saída registrada às/)).toHaveTextContent("Saída registrada às 13:26.");
    expect(screen.getByText("Não houve cobrança, por isso não há recibo.")).toBeInTheDocument();
    expect(screen.getByText("Empresa de Teste")).toBeInTheDocument();
  });

  it("anuncia como status e leva o foco ao título", () => {
    renderWithTheme(<SaidaRegistrada dataHoraSaida={hoje("13:26:00")} />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Saída registrada" })).toHaveFocus();
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it("sem empresa e placa mostra só o essencial", () => {
    renderWithTheme(<SaidaRegistrada dataHoraSaida={hoje("08:05:00")} />);
    expect(screen.getByText(/Saída registrada às/)).toHaveTextContent("às 08:05.");
    expect(screen.queryByText("Empresa de Teste")).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/placa/i)).not.toBeInTheDocument();
  });

  it("mostra a data quando a saída não é de hoje", () => {
    renderWithTheme(<SaidaRegistrada dataHoraSaida="2020-01-02T13:26:00" />);
    expect(screen.getByText(/Saída registrada às/)).toHaveTextContent(/02\/01\/2020/);
  });

  it("sem horário não quebra", () => {
    renderWithTheme(<SaidaRegistrada dataHoraSaida={null} />);
    expect(screen.getByText(/Saída registrada às/)).toHaveTextContent("às —.");
  });
});
