import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithTheme } from "@/test/render";
import { PagamentoPixCard, type PagamentoPixCardProps } from "./PagamentoPixCard";

const base: PagamentoPixCardProps = { valor: 5, cobreAte: "2026-11-24T13:26:00", gerando: false, erro: null, onPagar: () => {} };

describe("PagamentoPixCard", () => {
  it("explica o valor e até quando a saída fica liberada", () => {
    renderWithTheme(<PagamentoPixCard {...base} />);
    expect(screen.getByLabelText("Pagamento antecipado")).toHaveTextContent(/Pagando R\$\s*5,00 pelo Pix, a saída fica liberada até 13:26/);
    expect(screen.getByText(/só a diferença é cobrada na saída/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Pagar R\$\s*5,00 com Pix/ })).toBeEnabled();
  });

  it("quando o valor não sobe mais, não fala em diferença", () => {
    renderWithTheme(<PagamentoPixCard {...base} cobreAte={null} />);
    expect(screen.queryByText(/diferença/)).not.toBeInTheDocument();
    expect(screen.getByText(/nada a mais para pagar na saída/)).toBeInTheDocument();
  });

  it("sem saber até quando, não inventa horário", () => {
    renderWithTheme(<PagamentoPixCard {...base} cobreAte={undefined} />);
    expect(screen.queryByText(/liberada até/)).not.toBeInTheDocument();
    expect(screen.getByText(/só a diferença é cobrada na saída/)).toBeInTheDocument();
  });

  it("chama onPagar ao tocar no botão", async () => {
    const onPagar = vi.fn();
    renderWithTheme(<PagamentoPixCard {...base} onPagar={onPagar} />);
    await userEvent.setup().click(screen.getByRole("button", { name: /Pagar/ }));
    expect(onPagar).toHaveBeenCalledTimes(1);
  });

  it("enquanto gera, desabilita o botão e avisa o progresso", () => {
    renderWithTheme(<PagamentoPixCard {...base} gerando />);
    expect(screen.getByRole("button", { name: "Gerando Pix..." })).toBeDisabled();
  });

  it("mostra o erro ao gerar e mantém o botão para tentar de novo", () => {
    renderWithTheme(<PagamentoPixCard {...base} erro="falha" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível gerar o Pix");
    expect(screen.getByRole("button", { name: /Pagar/ })).toBeEnabled();
  });

  it("com o Pix indisponível, orienta a pagar na saída e não oferece o botão", () => {
    renderWithTheme(<PagamentoPixCard {...base} erro="indisponivel" />);
    expect(screen.getByRole("status")).toHaveTextContent("Pix indisponível no momento. Você pode pagar na saída.");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
