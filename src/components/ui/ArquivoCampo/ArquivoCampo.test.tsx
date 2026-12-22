import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderWithTheme } from "@/test/render";
import { ArquivoCampo } from "./ArquivoCampo";

describe("ArquivoCampo", () => {
  it("sem arquivo, oferece escolher e mostra a dica", () => {
    renderWithTheme(<ArquivoCampo label="PDF da nota" value={null} onChange={() => {}} hint="Até 5 MB" />);
    expect(screen.getByRole("button", { name: "Escolher arquivo" })).toBeInTheDocument();
    expect(screen.getByText("Até 5 MB")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Remover/ })).toBeNull();
  });

  it("escolher entrega o arquivo a quem usa", () => {
    const onChange = vi.fn();
    const { container } = renderWithTheme(<ArquivoCampo label="PDF da nota" value={null} onChange={onChange} accept="application/pdf" />);
    const arquivo = new File(["x"], "nota.pdf", { type: "application/pdf" });
    fireEvent.change(container.querySelector('input[type="file"]') as HTMLInputElement, { target: { files: [arquivo] } });
    expect(onChange).toHaveBeenCalledWith(arquivo);
  });

  it("com arquivo, mostra nome e tamanho e permite remover", () => {
    const onChange = vi.fn();
    const arquivo = new File([new Uint8Array(2048)], "nota.pdf", { type: "application/pdf" });
    renderWithTheme(<ArquivoCampo label="PDF da nota" value={arquivo} onChange={onChange} />);
    expect(screen.getByText("nota.pdf")).toBeInTheDocument();
    expect(screen.getByText("2 KB")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Remover nota.pdf" }));
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("mostra o erro no lugar da dica", () => {
    renderWithTheme(<ArquivoCampo label="PDF da nota" value={null} onChange={() => {}} hint="Até 5 MB" error="Envie um arquivo PDF." />);
    expect(screen.getByText("Envie um arquivo PDF.")).toBeInTheDocument();
    expect(screen.queryByText("Até 5 MB")).toBeNull();
  });
});
