import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithTheme } from "@/test/render";
// O hook decide pelo teclado do Murel ou pelo do sistema; aqui só interessa o que a barra faz com a resposta.
const teclado = vi.hoisted(() => ({ aberto: false }));
vi.mock("@/hooks/useTecladoAberto", () => ({ useTecladoAberto: () => teclado.aberto }));

import { DockBar } from "./DockBar";

describe("DockBar", () => {
  beforeEach(() => {
    teclado.aberto = false;
  });

  it("é uma região nomeada com o conteúdo recebido", () => {
    renderWithTheme(
      <DockBar aria-label="Simulador">
        <button type="button">Ajustar</button>
      </DockBar>,
    );
    const regiao = screen.getByRole("region", { name: "Simulador" });
    expect(regiao).toContainElement(screen.getByRole("button", { name: "Ajustar" }));
  });

  it("publica --dock-altura enquanto está montada e remove ao desmontar", () => {
    const { unmount } = renderWithTheme(
      <DockBar aria-label="Simulador">
        <span>Resultado</span>
      </DockBar>,
    );
    // Sem layout no jsdom, vale a altura do token (72px).
    expect(document.documentElement.style.getPropertyValue("--dock-altura")).toBe("72px");
    unmount();
    expect(document.documentElement.style.getPropertyValue("--dock-altura")).toBe("");
  });

  it("com um teclado na tela a barra sai da frente do campo, e volta quando ele fecha", () => {
    teclado.aberto = true;
    const { rerender } = renderWithTheme(
      <DockBar aria-label="Simulador">
        <span>Resultado</span>
      </DockBar>,
    );
    // Escondida (display: none) a barra sai até da árvore de acessibilidade: acha-se pelo rótulo.
    expect(screen.getByLabelText("Simulador")).not.toBeVisible();

    teclado.aberto = false;
    rerender(
      <DockBar aria-label="Simulador">
        <span>Resultado</span>
      </DockBar>,
    );
    expect(screen.getByRole("region", { name: "Simulador" })).toBeVisible();
  });
});
