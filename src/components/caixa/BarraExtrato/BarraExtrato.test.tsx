import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithTheme } from "@/test/render";
import { FILTRO_PADRAO } from "../movimentos";
import { BarraExtrato } from "./BarraExtrato";

const mobile = vi.hoisted(() => ({ valor: false }));
vi.mock("@/hooks/useMediaQuery", () => ({ useIsMobile: () => mobile.valor, useMediaQuery: () => false }));

const contagem = { todos: 5, entrada: 3, saida: 1, sangria: 1 };
const turnos = [
  { turnoId: 1, usuario: "Ana", dataHoraInicio: "2026-10-12T08:00:00" },
  { turnoId: 2, usuario: "Beto", dataHoraInicio: "2026-10-12T14:00:00" },
];

function renderBarra(extra: Partial<React.ComponentProps<typeof BarraExtrato>> = {}) {
  const props = { onTipo: vi.fn(), onTurno: vi.fn(), ...extra };
  renderWithTheme(
    <BarraExtrato
      filtro={FILTRO_PADRAO}
      contagem={contagem}
      turnos={turnos}
      acoes={
        <>
          <button type="button">Baixar CSV</button>
          <button type="button">Baixar PDF</button>
        </>
      }
      {...props}
    />,
  );
  return props;
}

// jsdom não implementa <dialog>.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute("open");
  };
});

beforeEach(() => {
  mobile.valor = false;
});

describe("BarraExtrato", () => {
  it("no desktop, tipo, turno, CSV e PDF ficam na mesma barra, com exportar agrupado", async () => {
    const { onTipo, onTurno } = renderBarra();

    expect(screen.getByRole("group", { name: "Tipo de movimento" })).toBeInTheDocument();
    expect(screen.getByLabelText("Turno")).toBeInTheDocument();
    const exportar = within(screen.getByRole("group", { name: "Exportar" }));
    expect(exportar.getByRole("button", { name: "Baixar CSV" })).toBeInTheDocument();
    expect(exportar.getByRole("button", { name: "Baixar PDF" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /Sangrias/ }));
    expect(onTipo).toHaveBeenCalledWith("sangria");
    await userEvent.selectOptions(screen.getByLabelText("Turno"), "2");
    expect(onTurno).toHaveBeenCalledWith(2);
    await userEvent.selectOptions(screen.getByLabelText("Turno"), "");
    expect(onTurno).toHaveBeenLastCalledWith(null);
  });

  it("sem turnos não mostra o filtro de turno, e sem ações não mostra exportar", () => {
    renderBarra({ turnos: undefined, acoes: undefined });

    expect(screen.queryByLabelText("Turno")).not.toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Exportar" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Exportar" })).not.toBeInTheDocument();
  });

  it("no celular, exportar vira um botão que abre CSV e PDF", async () => {
    mobile.valor = true;
    renderBarra();

    expect(screen.queryByRole("group", { name: "Exportar" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Exportar" }));
    expect(screen.getByRole("button", { name: "Baixar CSV", hidden: true })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Baixar PDF", hidden: true })).toBeInTheDocument();
  });
});
