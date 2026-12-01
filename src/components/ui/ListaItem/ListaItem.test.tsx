import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithTheme } from "@/test/render";
import { ListaItem } from "./ListaItem";

describe("ListaItem", () => {
  it("vira link quando recebe href, com o cartão inteiro como alvo", () => {
    renderWithTheme(
      <ListaItem href="/caixa/historico/7" aria-label="Ver extrato do caixa 7">
        <span>Caixa 7</span>
      </ListaItem>,
    );
    const link = screen.getByRole("link", { name: "Ver extrato do caixa 7" });
    expect(link).toHaveAttribute("href", "/caixa/historico/7");
    expect(link).toHaveTextContent("Caixa 7");
  });

  it("vira botão quando recebe onClick e expõe aria-expanded", async () => {
    const onClick = vi.fn();
    renderWithTheme(
      <ListaItem onClick={onClick} aria-expanded={false}>
        Movimento
      </ListaItem>,
    );
    const botao = screen.getByRole("button", { name: "Movimento" });
    expect(botao).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(botao);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("aciona o botão pelo teclado", async () => {
    const onClick = vi.fn();
    renderWithTheme(<ListaItem onClick={onClick}>Movimento</ListaItem>);
    await userEvent.tab();
    expect(screen.getByRole("button")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
