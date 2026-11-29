import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { renderWithProviders } from "@/test/render";
import type { ComprovanteCliente, PagamentoPixPedido, SituacaoComprovante } from "@/types/veiculo";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("@/lib/api/services/patio", () => ({
  consultarComprovante: vi.fn(),
  consultarSituacaoComprovante: vi.fn(),
  solicitarPagamentoPix: vi.fn(),
}));
vi.mock("./reciboPdf", () => ({ baixarReciboPdf: vi.fn() }));
vi.mock("./reciboPixPdf", () => ({ baixarReciboPixPdf: vi.fn() }));

import { consultarComprovante, consultarSituacaoComprovante, solicitarPagamentoPix } from "@/lib/api/services/patio";
import { ComprovantePublico } from "./ComprovantePublico";

const comprovante: ComprovanteCliente = {
  cnpj: "66326569000150",
  razaoSocial: "Estacionamento Central",
  endereco: null,
  telefone: null,
  placa: "LWJ2686",
  modelo: null,
  cor: null,
  categoriaId: 2,
  categoriaDescricao: "Carro pequeno",
  dataHoraEntrada: "2026-10-17T10:06:06",
  dataHoraConsulta: "2026-10-17T11:11:21",
  minutosPermanencia: 65,
  permanencia: "1h 5min",
  sequencial: 7888,
  token: "227SUSYV",
  valorAtual: 12.5,
};

const pedido: PagamentoPixPedido = {
  status: 1,
  valor: 12.5,
  cobreAte: "2026-10-17T12:26:00",
  copiaECola: "00020126580014BR.GOV.BCB.PIX0136chave-fake",
  expiraEm: "2099-10-17T11:21:21",
  idPix: null,
};

const noPatio: SituacaoComprovante = { situacao: 1, tokenRecibo: null, dataHoraSaida: null };
const comRecibo: SituacaoComprovante = { situacao: 2, tokenRecibo: "RECIBO123", dataHoraSaida: "2026-10-17T11:30:00" };
const semValor: SituacaoComprovante = { situacao: 2, tokenRecibo: null, dataHoraSaida: "2026-10-17T11:30:00" };

const situacao = vi.mocked(consultarSituacaoComprovante);
const naoEncontrado = () => new ApiError("not_found", undefined, 404);

describe("ComprovantePublico: saída do veículo", () => {
  beforeEach(() => {
    replace.mockReset();
    vi.mocked(consultarComprovante).mockReset();
    vi.mocked(solicitarPagamentoPix).mockReset();
    situacao.mockReset();
    vi.mocked(consultarComprovante).mockResolvedValue(comprovante);
    situacao.mockResolvedValue(noPatio);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("com o veículo no pátio, consulta a situação e a tela fica como está", async () => {
    renderWithProviders(<ComprovantePublico token="227SUSYV" />);
    expect(await screen.findByText("Veículo no pátio")).toBeInTheDocument();
    await waitFor(() => expect(situacao).toHaveBeenCalledWith("227SUSYV"));
    expect(replace).not.toHaveBeenCalled();
    expect(screen.getByText("Veículo no pátio")).toBeInTheDocument();
  });

  it("saída com valor: mostra o carregamento e abre o recibo no lugar do comprovante", async () => {
    situacao.mockResolvedValue(comRecibo);
    renderWithProviders(<ComprovantePublico token="227SUSYV" />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/recibo/RECIBO123"));
    expect(replace).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status", { name: "Carregando comprovante" })).toBeInTheDocument();
    expect(screen.queryByText("Veículo no pátio")).not.toBeInTheDocument();
  });

  it("saída sem valor: mostra a saída registrada, com empresa e placa, e não abre recibo", async () => {
    situacao.mockResolvedValue(semValor);
    renderWithProviders(<ComprovantePublico token="227SUSYV" />);
    expect(await screen.findByRole("heading", { name: "Saída registrada" })).toBeInTheDocument();
    expect(screen.getByText(/Saída registrada às/)).toHaveTextContent("às 17/10/2026");
    expect(screen.getByText("Estacionamento Central")).toBeInTheDocument();
    expect(screen.getByText("LWJ-2686")).toBeInTheDocument();
    expect(screen.queryByText("Veículo no pátio")).not.toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it("detecta a saída em uma verificação seguinte", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    situacao.mockResolvedValueOnce(noPatio).mockResolvedValue(comRecibo);
    renderWithProviders(<ComprovantePublico token="227SUSYV" />);
    await screen.findByText("Veículo no pátio");
    expect(replace).not.toHaveBeenCalled();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_000);
    });
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/recibo/RECIBO123"));
  });

  it("comprovante não encontrado e saída com valor: abre o recibo sem mostrar erro", async () => {
    vi.mocked(consultarComprovante).mockRejectedValue(naoEncontrado());
    situacao.mockResolvedValue(comRecibo);
    renderWithProviders(<ComprovantePublico token="227SUSYV" />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/recibo/RECIBO123"));
    expect(screen.queryByRole("heading", { name: "Comprovante não encontrado" })).not.toBeInTheDocument();
    expect(situacao).toHaveBeenCalledTimes(1);
  });

  it("comprovante não encontrado e saída sem valor: mostra a saída registrada sem empresa e placa", async () => {
    vi.mocked(consultarComprovante).mockRejectedValue(naoEncontrado());
    situacao.mockResolvedValue(semValor);
    renderWithProviders(<ComprovantePublico token="227SUSYV" />);
    expect(await screen.findByRole("heading", { name: "Saída registrada" })).toBeInTheDocument();
    expect(screen.queryByText("Estacionamento Central")).not.toBeInTheDocument();
    expect(screen.queryByText("LWJ-2686")).not.toBeInTheDocument();
  });

  it("comprovante não encontrado enquanto a situação carrega: mostra o carregamento, não o erro", async () => {
    vi.mocked(consultarComprovante).mockRejectedValue(naoEncontrado());
    situacao.mockReturnValue(new Promise(() => {}));
    renderWithProviders(<ComprovantePublico token="227SUSYV" />);
    await waitFor(() => expect(situacao).toHaveBeenCalled());
    expect(screen.getByRole("status", { name: "Carregando comprovante" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Comprovante não encontrado" })).not.toBeInTheDocument();
  });

  it.each([
    ["veículo no pátio", () => situacao.mockResolvedValue(noPatio)],
    ["ticket não encontrado", () => situacao.mockRejectedValue(naoEncontrado())],
    ["limite de consultas", () => situacao.mockRejectedValue(new ApiError("rate_limited", undefined, 429))],
    ["falha de rede", () => situacao.mockRejectedValue(new ApiError("network"))],
  ])("comprovante não encontrado e situação com %s: mostra não encontrado", async (_nome, preparar) => {
    vi.mocked(consultarComprovante).mockRejectedValue(naoEncontrado());
    preparar();
    renderWithProviders(<ComprovantePublico token="227SUSYV" />);
    expect(await screen.findByRole("heading", { name: "Comprovante não encontrado" })).toBeInTheDocument();
    expect(situacao).toHaveBeenCalledTimes(1);
    expect(replace).not.toHaveBeenCalled();
  });

  it("com a tela do Pix aberta, desfaz a entrada do histórico antes de abrir o recibo", async () => {
    const comPix = { ...comprovante, pagamentoDigital: { disponivel: true } };
    vi.mocked(consultarComprovante).mockResolvedValue(comPix);
    vi.mocked(solicitarPagamentoPix).mockResolvedValue(pedido);
    const voltar = vi.spyOn(window.history, "back").mockImplementation(() => {
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    const user = userEvent.setup();
    renderWithProviders(<ComprovantePublico token="227SUSYV" />);
    await user.click(await screen.findByRole("button", { name: /Pagar .* com Pix/ }));
    await screen.findByRole("heading", { name: "Pagar com Pix" });
    expect(replace).not.toHaveBeenCalled();

    // Voltar à aba consulta na hora: a verificação detecta a saída sem esperar o próximo ritmo.
    situacao.mockResolvedValue(comRecibo);
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/recibo/RECIBO123"));
    expect(voltar).toHaveBeenCalledTimes(1);
    expect(voltar.mock.invocationCallOrder[0]).toBeLessThan(replace.mock.invocationCallOrder[0]);
    voltar.mockRestore();
  });
});
