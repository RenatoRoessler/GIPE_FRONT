import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderWithTheme } from "@/test/render";
import { Chips } from "./Chips";

const options = [
  { id: "a", label: "Todas" },
  { id: "b", label: "Sem CPF/CNPJ" },
];

describe("Chips", () => {
  it("marca a opção atual com aria-pressed", () => {
    renderWithTheme(<Chips options={options} value="a" onChange={() => {}} aria-label="Filtros" />);
    expect(screen.getByRole("button", { name: "Todas" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Sem CPF/CNPJ" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("group", { name: "Filtros" })).toBeInTheDocument();
  });

  it("troca a opção ao clicar e não faz nada desabilitado", () => {
    const onChange = vi.fn();
    const { rerender } = renderWithTheme(<Chips options={options} value="a" onChange={onChange} aria-label="Filtros" />);
    fireEvent.click(screen.getByRole("button", { name: "Sem CPF/CNPJ" }));
    expect(onChange).toHaveBeenCalledWith("b");

    onChange.mockClear();
    rerender(<Chips options={options} value="a" onChange={onChange} aria-label="Filtros" disabled />);
    fireEvent.click(screen.getByRole("button", { name: "Sem CPF/CNPJ" }));
    expect(onChange).not.toHaveBeenCalled();
  });
});
