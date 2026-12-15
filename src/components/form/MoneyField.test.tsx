import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderWithTheme } from "@/test/render";
import { useAppForm } from "./form";

function Exemplo({ inicial = "" }: { inicial?: string }) {
  const form = useAppForm({ defaultValues: { valor: inicial } });
  return (
    <form.AppField name="valor">{(field) => <field.MoneyField label="Valor" />}</form.AppField>
  );
}

describe("MoneyField", () => {
  it("deixa digitar o valor em reais e aplica a máscara", async () => {
    renderWithTheme(<Exemplo />);
    const campo = screen.getByLabelText("Valor");

    await userEvent.type(campo, "1234,5");

    expect(campo).toHaveValue("1.234,5");
  });

  it("ignora letras e limita a duas casas decimais", async () => {
    renderWithTheme(<Exemplo />);
    const campo = screen.getByLabelText("Valor");

    await userEvent.type(campo, "ab70,999");

    expect(campo).toHaveValue("70,99");
  });

  it("mostra o valor que já estava no formulário", () => {
    renderWithTheme(<Exemplo inicial="35,00" />);

    expect(screen.getByLabelText("Valor")).toHaveValue("35,00");
  });
});

function ExemploComPasso({ inicial = "" }: { inicial?: string }) {
  const form = useAppForm({ defaultValues: { valor: inicial } });
  return <form.AppField name="valor">{(field) => <field.MoneyField label="Valor" passo={1} min={0} max={9999} />}</form.AppField>;
}

describe("MoneyField com − e +", () => {
  it("os botões andam R$ 1,00 por vez e o campo continua digitável", async () => {
    renderWithTheme(<ExemploComPasso inicial="35,00" />);
    const campo = screen.getByLabelText("Valor");

    await userEvent.click(screen.getByRole("button", { name: "Aumentar valor" }));
    expect(campo).toHaveValue("36,00");
    await userEvent.click(screen.getByRole("button", { name: "Diminuir valor" }));
    await userEvent.click(screen.getByRole("button", { name: "Diminuir valor" }));
    expect(campo).toHaveValue("34,00");

    await userEvent.clear(campo);
    await userEvent.type(campo, "70,5");
    expect(campo).toHaveValue("70,5");
    await userEvent.click(screen.getByRole("button", { name: "Aumentar valor" }));
    expect(campo).toHaveValue("71,50");
  });

  it("vazio, o primeiro toque leva ao mínimo; no mínimo o − fica desabilitado", async () => {
    renderWithTheme(<ExemploComPasso />);

    await userEvent.click(screen.getByRole("button", { name: "Aumentar valor" }));

    expect(screen.getByLabelText("Valor")).toHaveValue("0,00");
    expect(screen.getByRole("button", { name: "Diminuir valor" })).toBeDisabled();
  });

  it("respeita o máximo", async () => {
    renderWithTheme(<ExemploComPasso inicial="9.999,00" />);

    expect(screen.getByRole("button", { name: "Aumentar valor" })).toBeDisabled();
  });
});
