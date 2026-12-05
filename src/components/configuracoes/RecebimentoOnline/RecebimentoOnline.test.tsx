import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { renderWithProviders } from "@/test/render";

const configuracao = vi.hoisted(() => ({ getConfiguracao: vi.fn(), updateConfiguracao: vi.fn() }));
vi.mock("@/lib/api/services/configuracao", () => configuracao);
const recebimento = vi.hoisted(() => ({ getConexao: vi.fn(), iniciarConexao: vi.fn(), desconectar: vi.fn() }));
vi.mock("@/lib/api/services/recebimento", () => recebimento);
const externo = vi.hoisted(() => ({ irParaExterno: vi.fn() }));
vi.mock("@/lib/irParaExterno", () => externo);
const navegacao = vi.hoisted(() => ({ busca: "", replace: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: navegacao.replace }),
  useSearchParams: () => new URLSearchParams(navegacao.busca),
}));

import { RecebimentoOnline } from "./RecebimentoOnline";

const DESCONECTADA = { conectado: false, provedoresDisponiveis: [1] };
const CONECTADA = { conectado: true, provedoresDisponiveis: [1] };
const GRAVADA = { modelo: true, cor: true, prisma: false, servicos: true, recebimentoDigital: false, gorjetaDigital: true, entradaDiretoCamera: false };

// jsdom não implementa <dialog>.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute("open");
  };
});

beforeEach(() => {
  vi.clearAllMocks();
  navegacao.busca = "";
  configuracao.getConfiguracao.mockResolvedValue(GRAVADA);
  configuracao.updateConfiguracao.mockResolvedValue(undefined);
});

const botaoConectar = () => screen.findByRole("button", { name: "Conectar Mercado Pago" });

describe("RecebimentoOnline", () => {
  it("leva à autorização do Mercado Pago e bloqueia o segundo toque", async () => {
    recebimento.getConexao.mockResolvedValue(DESCONECTADA);
    recebimento.iniciarConexao.mockResolvedValue("https://auth.exemplo");
    renderWithProviders(<RecebimentoOnline />);
    await userEvent.click(await botaoConectar());

    await waitFor(() => expect(externo.irParaExterno.mock.calls[0]?.[0]).toBe("https://auth.exemplo"));
    expect(recebimento.iniciarConexao).toHaveBeenCalledWith(1);
    expect(screen.getByRole("button", { name: "Abrindo o Mercado Pago…" })).toBeDisabled();
  });

  it("na volta com a conta conectada, liga o recebimento sem mexer no resto e mostra o sucesso", async () => {
    navegacao.busca = "recebimento=conectado&provedor=1";
    recebimento.getConexao.mockResolvedValue(CONECTADA);
    renderWithProviders(<RecebimentoOnline />);

    expect(await screen.findByText("Seus clientes já podem pagar pelo ticket digital.")).toBeInTheDocument();
    await waitFor(() => expect(configuracao.updateConfiguracao).toHaveBeenCalledWith({ ...GRAVADA, recebimentoDigital: true }));
    expect(navegacao.replace).toHaveBeenCalledWith("/configuracoes", { scroll: false });
    expect(screen.getByText("Conectada")).toBeInTheDocument();
  });

  it("não confia no parâmetro quando a API diz que não há conexão", async () => {
    navegacao.busca = "recebimento=conectado";
    recebimento.getConexao.mockResolvedValue(DESCONECTADA);
    renderWithProviders(<RecebimentoOnline />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível conectar o Mercado Pago.");
    expect(configuracao.updateConfiguracao).not.toHaveBeenCalled();
  });

  it("na volta com erro, avisa e permite tentar de novo", async () => {
    navegacao.busca = "recebimento=erro";
    recebimento.getConexao.mockResolvedValue(DESCONECTADA);
    renderWithProviders(<RecebimentoOnline />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível conectar o Mercado Pago.");
    expect(await botaoConectar()).toBeEnabled();
  });

  it("se não conseguir ligar o recebimento, avisa e tenta de novo", async () => {
    navegacao.busca = "recebimento=conectado";
    recebimento.getConexao.mockResolvedValue(CONECTADA);
    configuracao.updateConfiguracao.mockRejectedValueOnce(new ApiError("server"));
    renderWithProviders(<RecebimentoOnline />);

    await screen.findByText("A conta foi conectada, mas não conseguimos ligar o recebimento online.");
    await userEvent.click(screen.getByRole("button", { name: "Tentar novamente", hidden: true }));
    expect(await screen.findByText("Seus clientes já podem pagar pelo ticket digital.")).toBeInTheDocument();
  });

  it("desconecta só depois de confirmar, desligando o recebimento digital", async () => {
    recebimento.getConexao.mockResolvedValueOnce(CONECTADA).mockResolvedValue(DESCONECTADA);
    recebimento.desconectar.mockResolvedValue(undefined);
    configuracao.getConfiguracao.mockResolvedValue({ ...GRAVADA, recebimentoDigital: true });
    renderWithProviders(<RecebimentoOnline />);

    await userEvent.click(await screen.findByRole("button", { name: "Desconectar" }));
    expect(recebimento.desconectar).not.toHaveBeenCalled();
    await userEvent.click(within(screen.getByRole("dialog", { name: "Desconectar o Mercado Pago?" })).getByRole("button", { name: "Desconectar" }));

    expect(await botaoConectar()).toBeEnabled();
    expect(configuracao.updateConfiguracao).toHaveBeenCalledWith({ ...GRAVADA, recebimentoDigital: false });
    expect(recebimento.desconectar).toHaveBeenCalledTimes(1);
  });

  it("se desconectar falhar, avisa e mantém a conta conectada", async () => {
    recebimento.getConexao.mockResolvedValue(CONECTADA);
    recebimento.desconectar.mockRejectedValue(new ApiError("server"));
    renderWithProviders(<RecebimentoOnline />);

    await userEvent.click(await screen.findByRole("button", { name: "Desconectar" }));
    await userEvent.click(within(screen.getByRole("dialog", { name: "Desconectar o Mercado Pago?" })).getByRole("button", { name: "Desconectar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível desconectar.");
    expect(screen.getByText("Conectada")).toBeInTheDocument();
  });

  it("some sem permissão", async () => {
    recebimento.getConexao.mockRejectedValue(new ApiError("forbidden"));
    const { container } = renderWithProviders(<RecebimentoOnline />);
    await waitFor(() => expect(container).not.toHaveTextContent("Receber pagamento online"));
  });
});
