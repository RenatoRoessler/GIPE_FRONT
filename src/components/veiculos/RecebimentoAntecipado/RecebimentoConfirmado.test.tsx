import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithTheme } from "@/test/render";
import { RecebimentoConfirmado } from "./RecebimentoConfirmado";

const recebimento = { valor: 10, forma: "2", limite: "Pode sair até 19:20" };

describe("RecebimentoConfirmado", () => {
  it("confirma o valor, a forma e até que horas o cliente pode sair", () => {
    renderWithTheme(<RecebimentoConfirmado recebimento={recebimento} onConcluir={() => {}} />);
    expect(screen.getByRole("status")).toHaveTextContent("Recebimento registrado");
    expect(screen.getByText(/R\$\s10,00 · Pix/)).toBeInTheDocument();
    expect(screen.getByText("Pode sair até 19:20")).toBeInTheDocument();
  });

  it("mostra só o valor quando a forma é desconhecida", () => {
    renderWithTheme(<RecebimentoConfirmado recebimento={{ ...recebimento, forma: "99" }} onConcluir={() => {}} />);
    expect(screen.queryByText(/·/)).not.toBeInTheDocument();
    expect(screen.getByText(/R\$\s10,00/)).toBeInTheDocument();
  });

  it("conclui ao tocar em Concluir", async () => {
    const onConcluir = vi.fn();
    renderWithTheme(<RecebimentoConfirmado recebimento={recebimento} onConcluir={onConcluir} />);
    await userEvent.click(screen.getByRole("button", { name: "Concluir" }));
    expect(onConcluir).toHaveBeenCalledTimes(1);
  });
});
