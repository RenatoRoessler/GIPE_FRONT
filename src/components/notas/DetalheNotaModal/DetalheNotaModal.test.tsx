import { fireEvent, screen } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { renderWithProviders } from "@/test/render";
import type { NotaFiscal } from "@/types/notaFiscal";

vi.mock("@/lib/api/services/notaFiscal", () => ({
  getNota: vi.fn(),
  listNotasPendentes: vi.fn(),
  listNotasLancadas: vi.fn(),
  lancarNota: vi.fn(),
  editarLancamento: vi.fn(),
  desfazerLancamento: vi.fn(),
  descartarNota: vi.fn(),
  restaurarNota: vi.fn(),
}));

import { getNota } from "@/lib/api/services/notaFiscal";
import { DetalheNotaModal } from "./DetalheNotaModal";

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute("open");
  };
});

const pendente: NotaFiscal = {
  notaFiscalId: 3,
  valor: 65,
  dataSolicitacao: "2026-12-18T18:39:13",
  dataLancamento: null,
  documento: null,
  nome: null,
  email: "renata@exemplo.com",
  placa: "RKD4F21",
  servico: "Estacionamento",
  descricaoFormaPagamento: "Pix",
  numeroNfse: null,
  chaveAcesso: null,
  codigoVerificacao: null,
  dataEmissaoNfse: null,
  possuiPdf: false,
  nfseEmissaoGuid: null,
};
const lancada: NotaFiscal = { ...pendente, dataLancamento: "2026-12-19T10:00:00", numeroNfse: "1042", dataEmissaoNfse: "2026-12-18T12:00:00", codigoVerificacao: "A7K2", possuiPdf: true };

const acoes = { onClose: vi.fn(), onLancar: vi.fn(), onEditar: vi.fn(), onDesfazer: vi.fn(), onDescartar: vi.fn() };

const historico = [
  { tipo: 1, descricao: "Nota solicitada", numeroNfse: null, motivo: null, responsavel: "Cliente", data: "2026-12-18T18:39:13" },
  { tipo: 2, descricao: "Lançou a nota nº 1042", numeroNfse: "1042", motivo: null, responsavel: "Everton", data: "2026-12-19T10:00:00" },
];

function abrir(nota: NotaFiscal, duplicada = false) {
  return renderWithProviders(<DetalheNotaModal nota={nota} duplicada={duplicada} {...acoes} />);
}

describe("DetalheNotaModal", () => {
  beforeEach(() => vi.clearAllMocks());

  it("pendente: histórico do mais recente ao mais antigo e ações de lançar e descartar", async () => {
    vi.mocked(getNota).mockResolvedValue({ pedido: pendente, historico });
    abrir(pendente);

    expect(screen.getByRole("heading", { name: "Pedido de nota" })).toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Carregando histórico" })).toBeInTheDocument();
    const itens = await screen.findAllByRole("listitem");
    expect(itens[0]).toHaveTextContent("Lançou a nota nº 1042");
    expect(itens[1]).toHaveTextContent("Nota solicitada");
    expect(itens[1]).toHaveTextContent("Cliente");

    fireEvent.click(screen.getByRole("button", { name: "Lançar nota" }));
    fireEvent.click(screen.getByRole("button", { name: "Descartar pedido" }));
    expect(acoes.onLancar).toHaveBeenCalled();
    expect(acoes.onDescartar).toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Desfazer lançamento" })).toBeNull();
  });

  it("alerta de possível duplicada só em pendente", async () => {
    vi.mocked(getNota).mockResolvedValue({ pedido: pendente, historico: [] });
    abrir(pendente, true);
    expect(screen.getByText(/Há outro pedido com o mesmo cliente/)).toBeInTheDocument();
    await screen.findByText("Histórico");
  });

  it("lançada: dados da nota, PDF anexado, Editar e Desfazer lançamento", async () => {
    vi.mocked(getNota).mockResolvedValue({ pedido: lancada, historico });
    abrir(lancada);

    expect(screen.getByRole("heading", { name: "Nota nº 1042" })).toBeInTheDocument();
    expect(screen.getByText("A7K2")).toBeInTheDocument();
    expect(screen.getByText("PDF anexado")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    fireEvent.click(screen.getByRole("button", { name: "Desfazer lançamento" }));
    expect(acoes.onEditar).toHaveBeenCalled();
    expect(acoes.onDesfazer).toHaveBeenCalled();
    await screen.findAllByRole("listitem");
  });

  it("nota emitida pelo sistema não oferece editar nem desfazer", async () => {
    vi.mocked(getNota).mockResolvedValue({ pedido: { ...lancada, nfseEmissaoGuid: "g" }, historico: [] });
    abrir({ ...lancada, nfseEmissaoGuid: "g" });
    expect(screen.queryByRole("button", { name: "Editar" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Desfazer lançamento" })).toBeNull();
    await screen.findByText("Histórico");
  });

  it("erro no histórico mostra aviso e tenta de novo", async () => {
    vi.mocked(getNota).mockRejectedValueOnce(new ApiError("server", "Falhou.", 500)).mockResolvedValue({ pedido: pendente, historico });
    abrir(pendente);

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível carregar o histórico.");
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findAllByRole("listitem")).toHaveLength(2);
  });
});
