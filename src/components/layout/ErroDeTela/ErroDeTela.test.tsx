import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithTheme } from "@/test/render";
import { ErroDeTela } from "./ErroDeTela";

describe("ErroDeTela", () => {
  it("avisa do erro, foca o título e oferece tentar de novo e voltar ao início", async () => {
    const onTentarNovamente = vi.fn();
    renderWithTheme(<ErroDeTela onTentarNovamente={onTentarNovamente} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Algo deu errado nesta tela");
    expect(screen.getByRole("heading", { name: "Algo deu errado nesta tela" })).toHaveFocus();
    expect(screen.getByRole("link", { name: "Ir para o início" })).toHaveAttribute("href", "/");

    await userEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(onTentarNovamente).toHaveBeenCalledTimes(1);
  });
});
