import { fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { TecladoProvider } from "@/components/teclado/TecladoProvider";
import { renderWithTheme } from "@/test/render";
import { CampoValor, mascararValor } from "./CampoValor";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

function Controlado({ error, esperado }: { error?: string; esperado?: string }) {
  const [valor, setValor] = useState("");
  return (
    <TecladoProvider>
      <CampoValor label="Dinheiro recebido" value={valor} onChange={setValor} error={error} esperado={esperado} />
    </TecladoProvider>
  );
}

describe("mascararValor", () => {
  it("agrupa milhares sem o R$ e mantém vazio vazio", () => {
    expect(mascararValor("1234,5")).toBe("1.234,5");
    expect(mascararValor("R$ 12")).toBe("12");
    expect(mascararValor("")).toBe("");
  });
});

describe("CampoValor", () => {
  it("tem rótulo, placeholder e prefixo de reais", () => {
    renderWithTheme(<Controlado />);
    const campo = screen.getByLabelText("Dinheiro recebido");
    expect(campo).toHaveAttribute("placeholder", "0,00");
    expect(screen.getByText("R$")).toBeInTheDocument();
  });

  it("aplica a máscara ao digitar", () => {
    renderWithTheme(<Controlado />);
    const campo = screen.getByLabelText("Dinheiro recebido");
    fireEvent.change(campo, { target: { value: "1250" } });
    expect(campo).toHaveValue("1.250");
  });

  it("liga o erro e o esperado ao campo para leitores de tela", () => {
    renderWithTheme(<Controlado error="Informe um valor válido" esperado="Esperado pelo sistema R$ 320,00" />);
    const campo = screen.getByLabelText("Dinheiro recebido");
    expect(campo).toHaveAttribute("aria-invalid", "true");
    expect(campo).toHaveAccessibleDescription("Informe um valor válido Esperado pelo sistema R$ 320,00");
  });
});
