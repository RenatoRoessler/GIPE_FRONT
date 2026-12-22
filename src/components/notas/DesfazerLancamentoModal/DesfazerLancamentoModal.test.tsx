import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { renderWithProviders } from "@/test/render";
import type { NotaFiscal } from "@/types/notaFiscal";

vi.mock("@/lib/api/services/notaFiscal", () => ({
  desfazerLancamento: vi.fn(),
  listNotasPendentes: vi.fn(),
  listNotasLancadas: vi.fn(),
  getNota: vi.fn(),
  lancarNota: vi.fn(),
  editarLancamento: vi.fn(),
  descartarNota: vi.fn(),
  restaurarNota: vi.fn(),
}));

import { desfazerLancamento } from "@/lib/api/services/notaFiscal";
import { DesfazerLancamentoModal } from "./DesfazerLancamentoModal";

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute("open");
  };
});

const nota: NotaFiscal = {
  notaFiscalId: 3,
  valor: 65,
  dataSolicitacao: "2026-12-18T18:39:13",
  dataLancamento: "2026-12-19T10:00:00",
  documento: null,
  nome: "Renata",
  email: "renata@exemplo.com",
  placa: "RKD4F21",
  servico: "Estacionamento",
  descricaoFormaPagamento: "Pix",
  numeroNfse: "1042",
  chaveAcesso: null,
  codigoVerificacao: null,
  dataEmissaoNfse: "2026-12-18T12:00:00",
  possuiPdf: false,
  nfseEmissaoGuid: null,
};

const handlers = { onClose: vi.fn(), onDesfeito: vi.fn() };

describe("DesfazerLancamentoModal", () => {
  beforeEach(() => vi.clearAllMocks());

  it("explica que não cancela a nota no portal", () => {
    renderWithProviders(<DesfazerLancamentoModal nota={nota} {...handlers} />);
    expect(screen.getByText(/Isso não cancela a nota no portal da prefeitura/)).toBeInTheDocument();
  });

  it("sem motivo, recusa no campo e não envia", async () => {
    const user = userEvent.setup();
    renderWithProviders(<DesfazerLancamentoModal nota={nota} {...handlers} />);
    await user.click(screen.getByRole("button", { name: "Desfazer lançamento" }));
    expect(await screen.findByText("Informe o motivo.")).toBeInTheDocument();
    expect(desfazerLancamento).not.toHaveBeenCalled();
  });

  it("com motivo, desfaz e avisa quem abriu", async () => {
    const user = userEvent.setup();
    vi.mocked(desfazerLancamento).mockResolvedValue(undefined);
    renderWithProviders(<DesfazerLancamentoModal nota={nota} {...handlers} />);

    await user.type(screen.getByLabelText("Motivo"), "Número errado");
    await user.click(screen.getByRole("button", { name: "Desfazer lançamento" }));

    await waitFor(() => expect(desfazerLancamento).toHaveBeenCalledWith(3, "Número errado"));
    await waitFor(() => expect(handlers.onDesfeito).toHaveBeenCalledWith(nota));
  });

  it("erro do back aparece e o motivo fica", async () => {
    const user = userEvent.setup();
    vi.mocked(desfazerLancamento).mockRejectedValue(new ApiError("server", "Nota emitida pelo sistema.", 400));
    renderWithProviders(<DesfazerLancamentoModal nota={nota} {...handlers} />);

    await user.type(screen.getByLabelText("Motivo"), "Teste");
    await user.click(screen.getByRole("button", { name: "Desfazer lançamento" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Nota emitida pelo sistema.");
    expect(screen.getByLabelText("Motivo")).toHaveValue("Teste");
    expect(handlers.onDesfeito).not.toHaveBeenCalled();
  });
});
