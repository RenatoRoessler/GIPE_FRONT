import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderWithTheme } from "@/test/render";
import { useAppForm } from "./form";

function Exemplo({ inicial = "" }: { inicial?: string }) {
  const form = useAppForm({ defaultValues: { minutos: inicial } });
  return (
    <form.AppField name="minutos">
      {(field) => <field.MinutesField label="Tolerância" min={0} max={120} passo={1} porExtenso={(m) => `${m} minutos`} />}
    </form.AppField>
  );
}

describe("MinutesField", () => {
  it("deixa digitar só dígitos", async () => {
    renderWithTheme(<Exemplo />);
    const campo = screen.getByLabelText("Tolerância");

    await userEvent.type(campo, "a9b0");

    expect(campo).toHaveValue("90");
    expect(screen.getByText("= 90 minutos")).toBeInTheDocument();
  });

  it("acima do máximo vale o máximo", async () => {
    renderWithTheme(<Exemplo />);
    const campo = screen.getByLabelText("Tolerância");

    await userEvent.type(campo, "999");

    expect(campo).toHaveValue("120");
    expect(screen.getByRole("button", { name: "Aumentar tolerância" })).toBeDisabled();
  });

  it("os botões andam 1 minuto por vez a partir do que foi digitado", async () => {
    renderWithTheme(<Exemplo inicial="10" />);
    const campo = screen.getByLabelText("Tolerância");

    await userEvent.click(screen.getByRole("button", { name: "Aumentar tolerância" }));
    expect(campo).toHaveValue("11");
    await userEvent.clear(campo);
    await userEvent.type(campo, "30");
    await userEvent.click(screen.getByRole("button", { name: "Diminuir tolerância" }));
    expect(campo).toHaveValue("29");
  });

  it("vazio, o primeiro toque leva ao mínimo; no mínimo o − fica desabilitado", async () => {
    renderWithTheme(<Exemplo />);

    await userEvent.click(screen.getByRole("button", { name: "Aumentar tolerância" }));

    expect(screen.getByLabelText("Tolerância")).toHaveValue("0");
    expect(screen.getByRole("button", { name: "Diminuir tolerância" })).toBeDisabled();
  });
});
