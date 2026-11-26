import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithTheme } from "@/test/render";
import { PagamentoConfirmado, type PagamentoConfirmadoProps } from "./PagamentoConfirmado";

const AGORA = new Date("2026-11-24T13:13:00").getTime();

const base: PagamentoConfirmadoProps = {
  token: "ZARJ48TV",
  placa: "SUX7J06",
  valor: 5,
  cobreAte: "2026-11-24T13:26:00",
  pagoEm: "2026-11-24T12:41:00",
  idPix: "E2E123",
  agoraServidorMs: AGORA,
  onVerTicket: () => {},
};

describe("PagamentoConfirmado", () => {
  it("confirma o pagamento e diz até quando a saída está liberada, com o foco no título", () => {
    renderWithTheme(<PagamentoConfirmado {...base} />);
    expect(screen.getByRole("heading", { name: "Pago · saída liberada" })).toHaveFocus();
    expect(screen.getByText(/Saia até/)).toHaveTextContent("Saia até 13:26 sem pagar mais nada.");
    expect(screen.getByText("13 min")).toBeInTheDocument();
    const barra = screen.getByRole("progressbar", { name: "Tempo restante" });
    expect(barra).toHaveAttribute("aria-valuenow", "13");
    expect(barra).toHaveAttribute("aria-valuemax", "45");
  });

  it("mostra o QR de saída do ticket com selo PAGO e o código", () => {
    renderWithTheme(<PagamentoConfirmado {...base} />);
    const cartao = screen.getByLabelText("QR code de saída");
    expect(within(cartao).getByText("PAGO")).toBeInTheDocument();
    expect(within(cartao).getByRole("img", { name: /QR code de saída do veículo/ })).toBeInTheDocument();
    expect(within(cartao).getByText("ZARJ48TV")).toBeInTheDocument();
  });

  it("mostra o recibo resumido", () => {
    renderWithTheme(<PagamentoConfirmado {...base} />);
    const recibo = screen.getByLabelText("Recibo do pagamento");
    expect(within(recibo).getByText("Valor").nextElementSibling).toHaveTextContent(/R\$\s*5,00/);
    expect(within(recibo).getByText("Forma").nextElementSibling).toHaveTextContent("Pix");
    expect(within(recibo).getByText("Pago em").nextElementSibling).toHaveTextContent(/24\/11\/2026|24\/11\/26/);
    expect(within(recibo).getByText("Placa").nextElementSibling).toHaveTextContent("SUX7J06");
    expect(within(recibo).getByText("ID Pix").nextElementSibling).toHaveTextContent("E2E123");
  });

  it("explica que, passando do horário, só a diferença é cobrada", () => {
    renderWithTheme(<PagamentoConfirmado {...base} />);
    expect(screen.getByRole("note")).toHaveTextContent("Passou das 13:26? Sem problema: na saída você paga só a diferença.");
  });

  it("omite o que não veio: hora do pagamento e id do Pix", () => {
    renderWithTheme(<PagamentoConfirmado {...base} pagoEm={null} idPix={null} />);
    expect(screen.queryByText("Pago em")).not.toBeInTheDocument();
    expect(screen.queryByText("ID Pix")).not.toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toBeInTheDocument();
  });

  it("depois do horário liberado, avisa que só a diferença será cobrada", () => {
    renderWithTheme(<PagamentoConfirmado {...base} agoraServidorMs={new Date("2026-11-24T13:40:00").getTime()} />);
    expect(screen.getByRole("heading", { name: "Pago · passou do horário liberado" })).toBeInTheDocument();
    expect(screen.getByText(/Na saída, só a diferença é cobrada/)).toBeInTheDocument();
    expect(screen.getByText("0 min")).toBeInTheDocument();
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
  });

  it("sem horário limite, diz que não há nada a pagar e esconde a barra e o aviso de diferença", () => {
    renderWithTheme(<PagamentoConfirmado {...base} cobreAte={null} />);
    expect(screen.getByText("Você não tem mais nada a pagar na saída.")).toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
    expect(screen.queryByText(/diferença/)).not.toBeInTheDocument();
  });

  it("sem a função de baixar, não oferece o recibo; leva de volta ao ticket", async () => {
    const onVerTicket = vi.fn();
    renderWithTheme(<PagamentoConfirmado {...base} onVerTicket={onVerTicket} />);
    expect(screen.queryByRole("button", { name: /Baixar/ })).not.toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("button", { name: "Ver ticket" }));
    expect(onVerTicket).toHaveBeenCalledTimes(1);
  });

  it("baixa o recibo em PDF e mostra o progresso enquanto gera", async () => {
    let terminar: () => void = () => {};
    const onBaixarRecibo = vi.fn(() => new Promise<void>((resolve) => (terminar = resolve)));
    const user = userEvent.setup();
    renderWithTheme(<PagamentoConfirmado {...base} onBaixarRecibo={onBaixarRecibo} />);

    await user.click(screen.getByRole("button", { name: "Baixar recibo" }));
    expect(onBaixarRecibo).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Gerando..." })).toBeDisabled();
    await act(async () => terminar());
    expect(await screen.findByRole("button", { name: "Baixar recibo" })).toBeEnabled();
  });

  it("avisa quando o recibo não pode ser gerado e permite tentar de novo", async () => {
    const onBaixarRecibo = vi.fn().mockRejectedValueOnce(new Error("falhou")).mockResolvedValueOnce(undefined);
    const user = userEvent.setup();
    renderWithTheme(<PagamentoConfirmado {...base} onBaixarRecibo={onBaixarRecibo} />);

    await user.click(screen.getByRole("button", { name: "Baixar recibo" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível gerar o recibo");
    await user.click(screen.getByRole("button", { name: "Baixar recibo" }));
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  });
});
