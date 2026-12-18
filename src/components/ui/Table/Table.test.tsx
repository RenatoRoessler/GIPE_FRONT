import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithTheme } from "@/test/render";
import { Table, TableBody, TableCell, TableHead, TableRow } from ".";

function tabela(cartoesAte?: "sm" | "md") {
  return (
    <Table cartoesAte={cartoesAte} aria-label="Exemplo">
      <TableHead>
        <TableRow>
          <TableCell head>Nome</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        <TableRow selected clickable>
          <TableCell data-label="Nome">Maria</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}

// O styled-components injeta o CSS em <style>; no jsdom as media queries não valem, mas o texto delas dá para ler.
const css = () => Array.from(document.querySelectorAll("style")).map((estilo) => estilo.textContent).join("\n");

describe("Table", () => {
  it("renderiza cabeçalho, linhas e células", () => {
    renderWithTheme(tabela());

    expect(screen.getByRole("table", { name: "Exemplo" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Nome" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "Maria" })).toBeInTheDocument();
  });

  it("marca a linha selecionada com aria-current", () => {
    renderWithTheme(tabela());

    expect(screen.getByRole("row", { name: "Maria" })).toHaveAttribute("aria-current", "true");
  });

  it("por padrão vira cartões até 480px", () => {
    renderWithTheme(tabela());

    expect(css()).toContain("max-width: 480px");
    expect(css()).not.toContain("max-width: 767px");
  });

  it("com cartoesAte=md vira cartões até 767px, na tabela, no cabeçalho, nas linhas e nas células", () => {
    renderWithTheme(tabela("md"));

    const ocorrencias = css().split("max-width: 767px").length - 1;
    // tabela, thead, tbody, tr e td
    expect(ocorrencias).toBeGreaterThanOrEqual(5);
  });
});
