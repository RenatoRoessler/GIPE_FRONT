import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithTheme } from "@/test/render";
import { FiltrosPrecos } from "./FiltrosPrecos";

const TIPOS = [
  { tipo: "padrao" as const, rotulo: "Padrão", total: 2 },
  { tipo: "convenio" as const, rotulo: "Convênio", total: 1 },
];

describe("FiltrosPrecos", () => {
  it("mostra os tipos com contagem e as quatro situações, marcando as escolhidas", () => {
    renderWithTheme(<FiltrosPrecos tipos={TIPOS} tipo="padrao" situacao="vigente" onTipo={vi.fn()} onSituacao={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Padrão · 2" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Convênio · 1" })).toHaveAttribute("aria-pressed", "false");
    for (const nome of ["Vigentes", "Agendadas", "Encerradas", "Inativas"]) {
      expect(screen.getByRole("button", { name: nome })).toBeInTheDocument();
    }
    expect(screen.getByRole("button", { name: "Vigentes" })).toHaveAttribute("aria-pressed", "true");
  });

  it("escolher um tipo ou uma situação avisa quem usa", async () => {
    const onTipo = vi.fn();
    const onSituacao = vi.fn();
    renderWithTheme(<FiltrosPrecos tipos={TIPOS} tipo="padrao" situacao="vigente" onTipo={onTipo} onSituacao={onSituacao} />);

    await userEvent.click(screen.getByRole("button", { name: "Convênio · 1" }));
    await userEvent.click(screen.getByRole("button", { name: "Agendadas" }));

    expect(onTipo).toHaveBeenCalledWith("convenio");
    expect(onSituacao).toHaveBeenCalledWith("agendada");
  });

  it("sem tipos, mostra só a situação", () => {
    renderWithTheme(<FiltrosPrecos tipos={[]} tipo={null} situacao="encerrada" onTipo={vi.fn()} onSituacao={vi.fn()} />);

    expect(screen.queryByRole("group", { name: "Tipo de regra" })).not.toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Situação" })).toBeInTheDocument();
  });
});
