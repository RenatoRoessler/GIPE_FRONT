import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithTheme } from "@/test/render";
import { CarregandoTela } from "./CarregandoTela";

describe("CarregandoTela", () => {
  it("anuncia o carregamento para leitores de tela", () => {
    renderWithTheme(<CarregandoTela />);

    expect(screen.getByRole("status")).toHaveTextContent("Carregando…");
  });
});
