import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithTheme } from "@/test/render";
import { ListaDetalhe, PainelDetalhe } from ".";

describe("ListaDetalhe", () => {
  it("sem detalhe mostra só a lista", () => {
    renderWithTheme(<ListaDetalhe lista={<p>linhas</p>} detalhe={null} />);

    expect(screen.getByText("linhas")).toBeInTheDocument();
    expect(screen.queryByRole("complementary")).not.toBeInTheDocument();
  });

  it("com detalhe mostra a lista e o painel lado a lado, sem esconder a lista", () => {
    renderWithTheme(<ListaDetalhe lista={<p>linhas</p>} detalhe={<PainelDetalhe titulo="Fatura 12" onFechar={vi.fn()}>conteúdo</PainelDetalhe>} />);

    expect(screen.getByText("linhas")).toBeInTheDocument();
    expect(screen.getByRole("complementary", { name: "Fatura 12" })).toHaveTextContent("conteúdo");
  });
});

describe("PainelDetalhe", () => {
  it("recebe o foco ao abrir, para o leitor de tela anunciar o painel", () => {
    renderWithTheme(<PainelDetalhe titulo="Maria" onFechar={vi.fn()}>x</PainelDetalhe>);

    expect(screen.getByRole("complementary", { name: "Maria" })).toHaveFocus();
  });

  it("o botão de fechar e o Esc fecham o painel", async () => {
    const onFechar = vi.fn();
    const user = userEvent.setup();
    renderWithTheme(<PainelDetalhe titulo="Maria" onFechar={onFechar}>x</PainelDetalhe>);

    await user.click(screen.getByRole("button", { name: "Fechar detalhe" }));
    expect(onFechar).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(screen.getByRole("complementary"), { key: "Escape" });
    expect(onFechar).toHaveBeenCalledTimes(2);
  });

  it("mostra o rodapé com as ações quando há", () => {
    renderWithTheme(
      <PainelDetalhe titulo="Maria" onFechar={vi.fn()} rodape={<button type="button">Editar</button>}>
        x
      </PainelDetalhe>,
    );
    expect(screen.getByRole("button", { name: "Editar" })).toBeInTheDocument();
  });
});
