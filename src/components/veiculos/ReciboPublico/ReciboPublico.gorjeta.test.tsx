import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { renderWithProviders } from "@/test/render";
import type { GorjetaEscolhida, GorjetaRecibo, ReciboCliente } from "@/types/veiculo";

vi.mock("@/lib/api/services/patio", () => ({ consultarRecibo: vi.fn() }));
vi.mock("@/lib/api/services/gorjeta", () => ({ escolherGorjeta: vi.fn() }));
vi.mock("./reciboSaidaPdf", () => ({ baixarReciboSaidaPdf: vi.fn() }));

import { escolherGorjeta } from "@/lib/api/services/gorjeta";
import { consultarRecibo } from "@/lib/api/services/patio";
import { ReciboPublico } from "./ReciboPublico";

const recibo: ReciboCliente = {
  cnpj: "66326569000150",
  razaoSocial: "Estacionamento Central",
  endereco: "Avenida Sete de Setembro, 123",
  telefone: "54996384949",
  placa: "HZB5188",
  modelo: "Fusion",
  cor: "preto",
  categoriaId: 7,
  categoriaNome: "Carro grande",
  dataEntrada: "2026-10-14T20:01:32.468252",
  dataSaida: "2026-10-22T11:41:32.432745",
  minutosPermanencia: 11019,
  permanencia: "7d 15h 39min",
  valor: 15100,
  formaPagamento: 1,
  descricaoFormaPagamento: "Dinheiro",
  token: "ABCD1234EF",
  notaFiscalSolicitada: false,
};

const gorjetaBase: GorjetaRecibo = { operador: "Marcos", sugestoes: [1, 2, 5], valorMinimo: 1, valorMaximo: 100, disponivel: true, gorjetaId: null, valor: null, status: null };
const pendente: GorjetaRecibo = { ...gorjetaBase, gorjetaId: 7, valor: 2, status: 1 };
const paga: GorjetaRecibo = { ...gorjetaBase, gorjetaId: 7, valor: 2, status: 2, disponivel: false };

const comPix = (expiraEm: string): GorjetaEscolhida => ({
  gorjetaId: 7,
  pedido: { status: 1, valor: 2, cobreAte: null, copiaECola: "00020126PIXGORJETA", expiraEm, idPix: null },
});
// Validade bem à frente do relógio real do aparelho (a contagem usa a hora local).
const DAQUI_A_UMA_HORA = () => new Date(Date.now() + 3_600_000).toISOString().slice(0, 19);

function abrir(gorjeta: GorjetaRecibo | null | undefined) {
  vi.mocked(consultarRecibo).mockResolvedValue({ ...recibo, gorjeta });
  return renderWithProviders(<ReciboPublico token="ABCD1234EF" />);
}

beforeEach(() => {
  vi.mocked(consultarRecibo).mockReset();
  vi.mocked(escolherGorjeta).mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("ReciboPublico: gorjeta", () => {
  it("sem o bloco da gorjeta, o recibo fica como era", async () => {
    abrir(undefined);
    await screen.findByRole("heading", { name: recibo.razaoSocial });
    expect(screen.queryByLabelText("Gorjeta para o operador")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Baixar PDF" })).toBeInTheDocument();
  });

  it("com a gorjeta ligada, oferece o valor entre o recibo e as ações", async () => {
    abrir(gorjetaBase);
    const bloco = await screen.findByLabelText("Gorjeta para o operador");
    expect(bloco).toHaveTextContent("Marcos");
    const slip = screen.getByLabelText("Dados da saída");
    const acoes = screen.getByRole("button", { name: "Baixar PDF" });
    expect(slip.compareDocumentPosition(bloco) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(bloco.compareDocumentPosition(acoes) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("escolhe o valor, mostra o Pix da gorjeta e volta ao recibo pelo botão voltar", async () => {
    vi.mocked(escolherGorjeta).mockResolvedValue(comPix(DAQUI_A_UMA_HORA()));
    const user = userEvent.setup();
    abrir(gorjetaBase);

    await user.click(await screen.findByRole("radio", { name: "R$ 2" }));
    await user.click(screen.getByRole("button", { name: /Dar gorjeta de/ }));

    expect(escolherGorjeta).toHaveBeenCalledWith("ABCD1234EF", 2);
    expect(await screen.findByRole("heading", { name: "Gorjeta por Pix" })).toBeInTheDocument();
    expect(screen.getByText("Para Marcos")).toBeInTheDocument();
    expect(screen.getByTestId("pix-copia-cola")).toHaveTextContent("00020126PIXGORJETA");
    expect(screen.queryByLabelText("Dados da saída")).not.toBeInTheDocument();

    vi.spyOn(window.history, "back").mockImplementation(() => {
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    await user.click(screen.getByRole("button", { name: "Voltar ao recibo" }));
    expect(await screen.findByLabelText("Dados da saída")).toBeInTheDocument();
  });

  it("sem conta de recebimento, avisa e continua no recibo", async () => {
    vi.mocked(escolherGorjeta).mockResolvedValue({ gorjetaId: 7, pedido: null });
    const user = userEvent.setup();
    abrir(gorjetaBase);

    await user.click(await screen.findByRole("radio", { name: "R$ 5" }));
    await user.click(screen.getByRole("button", { name: /Dar gorjeta de/ }));

    expect(await screen.findByText(/Não conseguimos gerar o pagamento agora/)).toBeInTheDocument();
    expect(screen.getByLabelText("Dados da saída")).toBeInTheDocument();
  });

  it("mostra o erro do back e permite tentar de novo", async () => {
    vi.mocked(escolherGorjeta).mockRejectedValueOnce(new ApiError("server", undefined, 500)).mockResolvedValueOnce(comPix(DAQUI_A_UMA_HORA()));
    const user = userEvent.setup();
    abrir(gorjetaBase);

    await user.click(await screen.findByRole("radio", { name: "R$ 2" }));
    await user.click(screen.getByRole("button", { name: /Dar gorjeta de/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível gerar o Pix");

    await user.click(screen.getByRole("button", { name: /Dar gorjeta de/ }));
    expect(await screen.findByRole("heading", { name: "Gorjeta por Pix" })).toBeInTheDocument();
  });

  it("gorjeta pendente: retoma o mesmo valor e mostra o Pix", async () => {
    vi.mocked(escolherGorjeta).mockResolvedValue(comPix(DAQUI_A_UMA_HORA()));
    const user = userEvent.setup();
    abrir(pendente);

    await user.click(await screen.findByRole("button", { name: "Continuar pagando" }));
    expect(escolherGorjeta).toHaveBeenCalledWith("ABCD1234EF", 2);
    expect(await screen.findByTestId("pix-copia-cola")).toBeInTheDocument();
  });

  it("gorjeta paga: só o agradecimento, sem nova escolha", async () => {
    abrir(paga);
    expect(await screen.findByRole("status", { name: "Gorjeta enviada" })).toHaveTextContent(/enviada ao Marcos/);
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
  });

  it("prazo encerrado sem gorjeta paga: o bloco some", async () => {
    abrir({ ...gorjetaBase, disponivel: false });
    await screen.findByRole("heading", { name: recibo.razaoSocial });
    expect(screen.queryByLabelText("Gorjeta para o operador")).not.toBeInTheDocument();
  });

  it("consulta o recibo enquanto a gorjeta está pendente e, ao ficar paga, mostra o agradecimento sozinho", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.mocked(consultarRecibo).mockResolvedValueOnce({ ...recibo, gorjeta: pendente }).mockResolvedValue({ ...recibo, gorjeta: paga });
    renderWithProviders(<ReciboPublico token="ABCD1234EF" />);

    await screen.findByRole("button", { name: "Continuar pagando" });
    expect(consultarRecibo).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_500);
    });
    await waitFor(() => expect(screen.getByRole("status", { name: "Gorjeta enviada" })).toBeInTheDocument());
    expect(vi.mocked(consultarRecibo).mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it("sem gorjeta pendente não consulta o recibo de novo", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    abrir(gorjetaBase);
    await screen.findByLabelText("Gorjeta para o operador");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(consultarRecibo).toHaveBeenCalledTimes(1);
  });
});
