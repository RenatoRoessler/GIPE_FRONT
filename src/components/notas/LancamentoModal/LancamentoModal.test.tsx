import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { renderWithProviders } from "@/test/render";
import type { NotaFiscal } from "@/types/notaFiscal";

vi.mock("@/lib/api/services/notaFiscal", () => ({
  lancarNota: vi.fn(),
  editarLancamento: vi.fn(),
  listNotasPendentes: vi.fn(),
  listNotasLancadas: vi.fn(),
  getNota: vi.fn(),
  desfazerLancamento: vi.fn(),
  descartarNota: vi.fn(),
  restaurarNota: vi.fn(),
}));

import { editarLancamento, lancarNota } from "@/lib/api/services/notaFiscal";
import { LancamentoModal } from "./LancamentoModal";

// jsdom não implementa <dialog>.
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

const lancada: NotaFiscal = { ...pendente, documento: "52998224725", nome: "Renata", dataLancamento: "2026-12-19T10:00:00", numeroNfse: "1042", dataEmissaoNfse: "2026-12-18T12:00:00", codigoVerificacao: "A7K2" };

const handlers = { onClose: vi.fn(), onSalvo: vi.fn() };

function abrir(modo: "lancar" | "editar", nota = pendente) {
  return renderWithProviders(<LancamentoModal nota={nota} modo={modo} {...handlers} />);
}

describe("LancamentoModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lançar: mostra o resumo do pedido e o atalho de copiar", () => {
    abrir("lancar");
    expect(screen.getByRole("heading", { name: "Lançar nota" })).toBeInTheDocument();
    expect(screen.getByText(/RKD4F21 · Estacionamento · R\$\s65,00/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copiar dados para emitir" })).toBeInTheDocument();
  });

  it("lança só com número e data (a data já vem de hoje)", async () => {
    const user = userEvent.setup();
    vi.mocked(lancarNota).mockResolvedValue(undefined);
    abrir("lancar");

    await user.type(screen.getByLabelText("Número da nota"), "1042");
    await user.click(screen.getByRole("button", { name: "Confirmar lançamento" }));

    await waitFor(() => expect(lancarNota).toHaveBeenCalled());
    const [id, dados] = vi.mocked(lancarNota).mock.calls[0];
    expect(id).toBe(3);
    expect(dados).toMatchObject({ numero: "1042", nome: "", documento: "", codigoVerificacao: "", chaveAcesso: "", pdf: null });
    await waitFor(() => expect(handlers.onSalvo).toHaveBeenCalledWith("lancar", expect.objectContaining({ numero: "1042" })));
  });

  it("número vazio, documento inválido e data futura são recusados no campo e nada é enviado", async () => {
    const user = userEvent.setup();
    abrir("lancar");

    await user.type(screen.getByLabelText(/CPF ou CNPJ/), "11111111111");
    await user.click(screen.getByRole("button", { name: "Confirmar lançamento" }));

    expect(await screen.findByText("Informe o número da nota.")).toBeInTheDocument();
    expect(screen.getByText("Documento inválido. Confira os números.")).toBeInTheDocument();
    expect(lancarNota).not.toHaveBeenCalled();
  });

  it("número repetido vem do back e aparece no campo", async () => {
    const user = userEvent.setup();
    vi.mocked(lancarNota).mockRejectedValue(new ApiError("validation", "Este número já foi lançado em outra nota.", 400));
    abrir("lancar");

    await user.type(screen.getByLabelText("Número da nota"), "1042");
    await user.click(screen.getByRole("button", { name: "Confirmar lançamento" }));

    expect(await screen.findByText("Este número já foi lançado em outra nota.")).toBeInTheDocument();
    expect(screen.getByLabelText("Número da nota")).toHaveAttribute("aria-invalid", "true");
    expect(handlers.onSalvo).not.toHaveBeenCalled();
  });

  it("outro erro do back vai para o aviso do topo e os dados ficam", async () => {
    const user = userEvent.setup();
    vi.mocked(lancarNota).mockRejectedValue(new ApiError("server", "Sem configuração fiscal.", 400));
    abrir("lancar");

    await user.type(screen.getByLabelText("Número da nota"), "1042");
    await user.click(screen.getByRole("button", { name: "Confirmar lançamento" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Sem configuração fiscal.");
    expect(screen.getByLabelText("Número da nota")).toHaveValue("1042");
  });

  it("editar: abre com os valores atuais e salva pelo PUT", async () => {
    const user = userEvent.setup();
    vi.mocked(editarLancamento).mockResolvedValue(undefined);
    abrir("editar", lancada);

    expect(screen.getByRole("heading", { name: "Editar lançamento" })).toBeInTheDocument();
    expect(screen.getByLabelText("Número da nota")).toHaveValue("1042");
    expect(screen.getByLabelText("Data de emissão")).toHaveValue("2026-12-18");
    expect(screen.getByLabelText("Código de verificação (opcional)")).toHaveValue("A7K2");
    expect(screen.queryByRole("button", { name: "Copiar dados para emitir" })).toBeNull();

    await user.clear(screen.getByLabelText("Número da nota"));
    await user.type(screen.getByLabelText("Número da nota"), "1043");
    await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() => expect(editarLancamento).toHaveBeenCalledWith(3, expect.objectContaining({ numero: "1043", dataEmissao: "2026-12-18" })));
    await waitFor(() => expect(handlers.onSalvo).toHaveBeenCalledWith("editar", expect.anything()));
  });

  it("copiar confirma ou avisa que não foi possível", async () => {
    const user = userEvent.setup();
    abrir("lancar");
    const escrever = vi.fn().mockRejectedValue(new Error("negado"));
    Object.defineProperty(navigator, "clipboard", { value: { writeText: escrever }, configurable: true });

    await user.click(screen.getByRole("button", { name: "Copiar dados para emitir" }));
    expect(await screen.findByRole("button", { name: "Não foi possível copiar" })).toBeInTheDocument();

    escrever.mockResolvedValue(undefined);
    await user.click(screen.getByRole("button", { name: "Não foi possível copiar" }));
    expect(await screen.findByRole("button", { name: "Dados copiados" })).toBeInTheDocument();
    expect(escrever.mock.calls[1][0]).toContain("E-mail: renata@exemplo.com");
  });
});
