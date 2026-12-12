import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithTheme } from "@/test/render";
import type { PagamentoPixPedido } from "@/types/veiculo";
import { PagamentoPixTela, type PagamentoPixTelaProps } from "./PagamentoPixTela";

const CODIGO = "00020126580014BR.GOV.BCB.PIX0136chave5204000053039865405";
const AGORA = new Date("2026-11-24T12:19:00").getTime();

const pedido: PagamentoPixPedido = {
  status: 1,
  valor: 5,
  cobreAte: "2026-11-24T13:26:00",
  copiaECola: CODIGO,
  expiraEm: "2026-11-24T12:29:00",
  idPix: null,
};

const base: PagamentoPixTelaProps = {
  empresa: "Estacionamento Central",
  placa: "SUX7J06",
  pedido,
  agoraServidorMs: AGORA,
  gerando: false,
  erroAoGerar: null,
  consultaFalhando: false,
  onVoltar: () => {},
  onGerarNovo: () => {},
};

function renderizar(props: Partial<PagamentoPixTelaProps> = {}) {
  const user = userEvent.setup();
  return { user, ...renderWithTheme(<PagamentoPixTela {...base} {...props} />) };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("PagamentoPixTela", () => {
  it("mostra valor, empresa, placa, horário de liberação, validade, código e QR; o foco vai ao título", () => {
    renderizar();
    expect(screen.getByRole("heading", { name: "Pagar com Pix" })).toHaveFocus();
    expect(screen.getByText("Estacionamento Central")).toBeInTheDocument();
    expect(screen.getByText(/R\$\s*5,00/)).toBeInTheDocument();
    expect(screen.getByText("SUX7J06")).toBeInTheDocument();
    expect(screen.getByText(/saída liberada até 13:26/)).toBeInTheDocument();
    expect(screen.getByText("10:00")).toBeInTheDocument();
    expect(screen.getByTestId("pix-copia-cola")).toHaveTextContent(CODIGO);
    expect(screen.getByRole("img", { name: "QR code do Pix" })).toBeInTheDocument();
    expect(screen.getByText("Aguardando pagamento")).toBeInTheDocument();
  });

  it("aceita título, rótulo, legenda e nome do botão de voltar próprios", () => {
    renderizar({ titulo: "Gorjeta por Pix", rotulo: "Para o Marcos", legenda: "Recibo da placa SUX7J06", rotuloVoltar: "Voltar ao recibo", empresa: undefined, placa: undefined });
    expect(screen.getByRole("heading", { name: "Gorjeta por Pix" })).toHaveFocus();
    expect(screen.getByText("Para o Marcos")).toBeInTheDocument();
    expect(screen.getByText("Recibo da placa SUX7J06")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Voltar ao recibo" })).toBeInTheDocument();
    expect(screen.queryByText(/saída liberada até/)).not.toBeInTheDocument();
  });

  it("sem horário de cobertura, não fala em liberação", () => {
    renderizar({ pedido: { ...pedido, cobreAte: null } });
    expect(screen.queryByText(/saída liberada até/)).not.toBeInTheDocument();
  });

  it("copia o código e confirma por instantes", async () => {
    const escrever = vi.fn().mockResolvedValue(undefined);
    const { user } = renderizar();
    Object.defineProperty(navigator, "clipboard", { value: { writeText: escrever }, configurable: true });

    await user.click(screen.getByRole("button", { name: "Copiar código Pix" }));
    expect(escrever).toHaveBeenCalledWith(CODIGO);
    expect(await screen.findByRole("button", { name: "Código copiado" })).toBeInTheDocument();
  });

  it("volta ao texto original depois de 2,5 s", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    // O userEvent.setup instala uma área de transferência de teste que aceita a escrita.
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderWithTheme(<PagamentoPixTela {...base} />);

    await user.click(screen.getByRole("button", { name: "Copiar código Pix" }));
    await screen.findByRole("button", { name: "Código copiado" });
    await act(async () => {
      vi.advanceTimersByTime(2_600);
    });
    expect(screen.getByRole("button", { name: "Copiar código Pix" })).toBeInTheDocument();
  });

  it("se a cópia falhar, seleciona o código e orienta a copiar à mão", async () => {
    const { user } = renderizar();
    Object.defineProperty(navigator, "clipboard", { value: { writeText: vi.fn().mockRejectedValue(new Error("negado")) }, configurable: true });

    await user.click(screen.getByRole("button", { name: "Copiar código Pix" }));
    expect(await screen.findByRole("button", { name: "Selecione e copie o código" })).toBeInTheDocument();
    expect(screen.getByTestId("pix-copia-cola")).toHaveTextContent(CODIGO);
    expect(window.getSelection()?.toString()).toContain("00020126580014BR.GOV.BCB.PIX");
  });

  it("sem suporte à área de transferência, também orienta a copiar à mão", async () => {
    const { user } = renderizar();
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });

    await user.click(screen.getByRole("button", { name: "Copiar código Pix" }));
    expect(await screen.findByRole("button", { name: "Selecione e copie o código" })).toBeInTheDocument();
  });

  it("volta ao ticket pelo botão de voltar", async () => {
    const onVoltar = vi.fn();
    const { user } = renderizar({ onVoltar });
    await user.click(screen.getByRole("button", { name: "Voltar ao ticket" }));
    expect(onVoltar).toHaveBeenCalledTimes(1);
  });

  it("com o código expirado, troca copiar por gerar um novo código", async () => {
    const onGerarNovo = vi.fn();
    const { user } = renderizar({ agoraServidorMs: AGORA + 11 * 60_000, onGerarNovo });

    expect(screen.queryByRole("button", { name: "Copiar código Pix" })).not.toBeInTheDocument();
    expect(screen.getAllByText("Código expirado").length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: "Gerar novo código" }));
    expect(onGerarNovo).toHaveBeenCalledTimes(1);
  });

  it("gerando um novo código, o botão fica desabilitado", () => {
    renderizar({ agoraServidorMs: AGORA + 11 * 60_000, gerando: true });
    expect(screen.getByRole("button", { name: "Gerando Pix..." })).toBeDisabled();
  });

  it("avisa quando não foi possível gerar um novo código", () => {
    renderizar({ agoraServidorMs: AGORA + 11 * 60_000, erroAoGerar: "falha" });
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível gerar um novo código");
  });

  it("avisa que está tentando de novo quando a consulta do status falha", () => {
    renderizar({ consultaFalhando: true });
    expect(screen.getByText("Não conseguimos atualizar. Tentando de novo…")).toBeInTheDocument();
    expect(screen.queryByText("Aguardando pagamento")).not.toBeInTheDocument();
  });
});
