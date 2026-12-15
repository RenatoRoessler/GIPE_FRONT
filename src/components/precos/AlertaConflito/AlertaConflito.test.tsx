import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithTheme } from "@/test/render";
import type { PrecoView } from "@/types/preco";
import { AlertaConflito } from "./AlertaConflito";

const preco = (id: number, descricao: string) => ({ rotatividadeId: id, descricao }) as PrecoView;

describe("AlertaConflito", () => {
  it("não aparece sem conflito", () => {
    renderWithTheme(<AlertaConflito conflitos={[]} precos={[]} />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("nomeia as tabelas e os dias em conflito", () => {
    renderWithTheme(
      <AlertaConflito
        conflitos={[
          { dia: 1, ids: [1, 2] },
          { dia: 7, ids: [1, 2] },
        ]}
        precos={[preco(1, "Final de Semana"), preco(2, "Teste"), preco(3, "Outra")]}
      />,
    );

    const alerta = screen.getByRole("status");
    expect(alerta).toHaveTextContent("Conflito de preços");
    expect(alerta).toHaveTextContent("Final de Semana e Teste valem ao mesmo tempo em domingo e sábado.");
    expect(alerta).not.toHaveTextContent("Outra");
  });
});
