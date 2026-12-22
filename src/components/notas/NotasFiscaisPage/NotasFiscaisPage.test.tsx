import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { renderWithProviders } from "@/test/render";
import type { NotaFiscal } from "@/types/notaFiscal";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
const busca = vi.hoisted(() => ({ aba: null as string | null }));
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(busca.aba ? `aba=${busca.aba}` : ""),
}));
vi.mock("@/lib/api/services/notaFiscal", () => ({
  listNotasPendentes: vi.fn(),
  listNotasLancadas: vi.fn(),
  getNota: vi.fn(),
  lancarNota: vi.fn(),
  editarLancamento: vi.fn(),
  desfazerLancamento: vi.fn(),
  descartarNota: vi.fn(),
  restaurarNota: vi.fn(),
}));

import {
  descartarNota,
  desfazerLancamento,
  editarLancamento,
  getNota,
  lancarNota,
  listNotasLancadas,
  listNotasPendentes,
  restaurarNota,
} from "@/lib/api/services/notaFiscal";
import { NotasFiscaisPage } from "./NotasFiscaisPage";

// jsdom não implementa <dialog>.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute("open");
  };
});

function nota(extra: Partial<NotaFiscal> = {}): NotaFiscal {
  return {
    notaFiscalId: 1,
    valor: 100,
    dataSolicitacao: "2026-10-22T10:00:00",
    dataLancamento: null,
    documento: null,
    nome: null,
    email: "maria@exemplo.com",
    placa: null,
    servico: "Estacionamento",
    descricaoFormaPagamento: "Pix",
    numeroNfse: null,
    chaveAcesso: null,
    codigoVerificacao: null,
    dataEmissaoNfse: null,
    possuiPdf: false,
    nfseEmissaoGuid: null,
    ...extra,
  };
}

const lancada = (extra: Partial<NotaFiscal> = {}) =>
  nota({ notaFiscalId: 5, nome: "João", documento: "52998224725", dataLancamento: "2026-10-10T10:00:00", numeroNfse: "1042", dataEmissaoNfse: "2026-10-10T12:00:00", ...extra });

// Congela só o relógio (a data de "hoje"); os timers continuam reais para a consulta e o userEvent funcionarem.
function fixarHoje() {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 9, 23, 12));
}

describe("NotasFiscaisPage", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  beforeEach(() => {
    vi.resetAllMocks();
    busca.aba = null;
    vi.mocked(listNotasLancadas).mockResolvedValue([]);
    vi.mocked(getNota).mockResolvedValue({ pedido: nota(), historico: [] });
  });

  it("abre nas pendentes, com título, abas com contagem e os cards", async () => {
    vi.mocked(listNotasPendentes).mockResolvedValue([nota(), nota({ notaFiscalId: 2, email: "outro@exemplo.com" })]);
    renderWithProviders(<NotasFiscaisPage />);

    expect(screen.getByRole("heading", { level: 1, name: "Notas Fiscais" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Pendentes/ })).toHaveAttribute("aria-selected", "true");
    expect(await screen.findByRole("tab", { name: "Pendentes, 2" })).toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(2);
  });

  it("trocar de aba atualiza a URL", async () => {
    vi.mocked(listNotasPendentes).mockResolvedValue([]);
    renderWithProviders(<NotasFiscaisPage />);

    await userEvent.setup().click(screen.getByRole("tab", { name: /Lançadas/ }));
    expect(router.replace).toHaveBeenCalledWith("/notas-fiscais?aba=lancadas", { scroll: false });
  });

  it("pendentes vazias mostram Tudo em dia", async () => {
    vi.mocked(listNotasPendentes).mockResolvedValue([]);
    renderWithProviders(<NotasFiscaisPage />);
    expect(await screen.findByText("Tudo em dia")).toBeInTheDocument();
  });

  it("acesso negado nas pendentes mostra só o aviso de permissão", async () => {
    vi.mocked(listNotasPendentes).mockRejectedValue(new ApiError("forbidden", undefined, 403));
    renderWithProviders(<NotasFiscaisPage />);

    expect(await screen.findByText("Você não tem permissão para acessar esta página.")).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });

  it("erro nas pendentes deixa tentar de novo", async () => {
    vi.mocked(listNotasPendentes).mockRejectedValueOnce(new ApiError("server", "Falhou.", 500));
    renderWithProviders(<NotasFiscaisPage />);

    await screen.findByRole("alert");
    vi.mocked(listNotasPendentes).mockResolvedValue([nota()]);
    await userEvent.setup().click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findAllByRole("article")).toHaveLength(1);
  });

  it("busca filtra os cards e Limpar filtros traz tudo de volta", async () => {
    const user = userEvent.setup();
    vi.mocked(listNotasPendentes).mockResolvedValue([nota({ nome: "Maria" }), nota({ notaFiscalId: 2, nome: "Carlos", email: "carlos@exemplo.com" })]);
    renderWithProviders(<NotasFiscaisPage />);
    await screen.findAllByRole("article");

    await user.type(screen.getByLabelText("Buscar nota"), "carlos");
    expect(screen.getAllByRole("article")).toHaveLength(1);

    await user.clear(screen.getByLabelText("Buscar nota"));
    await user.type(screen.getByLabelText("Buscar nota"), "zzz");
    expect(screen.getByText("Nada encontrado")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(screen.getAllByRole("article")).toHaveLength(2);
  });

  it("filtro Sem CPF/CNPJ mostra só quem não tem documento", async () => {
    const user = userEvent.setup();
    vi.mocked(listNotasPendentes).mockResolvedValue([nota({ documento: "52998224725" }), nota({ notaFiscalId: 2, documento: null })]);
    renderWithProviders(<NotasFiscaisPage />);
    await screen.findAllByRole("article");

    await user.click(screen.getByRole("button", { name: "Sem CPF/CNPJ" }));
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Sem CPF/CNPJ" })).toHaveAttribute("aria-pressed", "true");
  });

  it("lançar: confirma, avisa com Desfazer e o Desfazer devolve para Pendentes", async () => {
    const user = userEvent.setup();
    vi.mocked(listNotasPendentes).mockResolvedValue([nota()]);
    vi.mocked(lancarNota).mockResolvedValue(undefined);
    vi.mocked(desfazerLancamento).mockResolvedValue(undefined);
    renderWithProviders(<NotasFiscaisPage />);

    await user.click(await screen.findByRole("button", { name: "Lançar nota" }));
    await user.type(screen.getByLabelText("Número da nota"), "1042");
    await user.click(screen.getByRole("button", { name: "Confirmar lançamento" }));

    await waitFor(() => expect(lancarNota).toHaveBeenCalledWith(1, expect.objectContaining({ numero: "1042" })));
    expect(await screen.findByText("Nota nº 1042 lançada")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(() => expect(desfazerLancamento).toHaveBeenCalledWith(1, expect.any(String)));
    expect(await screen.findByText("Ação desfeita")).toBeInTheDocument();
  });

  it("descartar pelo detalhe avisa e o Desfazer restaura", async () => {
    const user = userEvent.setup();
    vi.mocked(listNotasPendentes).mockResolvedValue([nota()]);
    vi.mocked(descartarNota).mockResolvedValue(undefined);
    vi.mocked(restaurarNota).mockResolvedValue(undefined);
    renderWithProviders(<NotasFiscaisPage />);

    await user.click(await screen.findByRole("button", { name: "Detalhes" }));
    await user.click(await screen.findByRole("button", { name: "Descartar pedido" }));

    await waitFor(() => expect(descartarNota).toHaveBeenCalledWith(1));
    expect(await screen.findByText("Pedido descartado")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(() => expect(restaurarNota).toHaveBeenCalledWith(1));
  });

  it("lançadas: consulta o mês atual, até hoje, e mostra os cards", async () => {
    busca.aba = "lancadas";
    fixarHoje();
    vi.mocked(listNotasPendentes).mockResolvedValue([]);
    vi.mocked(listNotasLancadas).mockResolvedValue([lancada()]);
    renderWithProviders(<NotasFiscaisPage />);

    expect(screen.getByRole("tab", { name: /Lançadas/ })).toHaveAttribute("aria-selected", "true");
    await waitFor(() => expect(listNotasLancadas).toHaveBeenCalledWith({ de: "2026-10-01", ate: "2026-10-23" }));
    expect(await screen.findByText("1 nota lançada no período")).toBeInTheDocument();
    expect(screen.getByText("Lançada")).toBeInTheDocument();
  });

  it("lançadas: Mês passado consulta o mês anterior", async () => {
    busca.aba = "lancadas";
    fixarHoje();
    vi.mocked(listNotasPendentes).mockResolvedValue([]);
    renderWithProviders(<NotasFiscaisPage />);
    await screen.findByText("Nenhuma nota lançada neste período");

    await userEvent.setup().click(screen.getByRole("button", { name: "Mês passado" }));
    await waitFor(() => expect(listNotasLancadas).toHaveBeenLastCalledWith({ de: "2026-09-01", ate: "2026-09-30" }));
  });

  it("lançadas: Escolher período abre as datas e aplicar consulta de novo", async () => {
    busca.aba = "lancadas";
    fixarHoje();
    vi.mocked(listNotasPendentes).mockResolvedValue([]);
    renderWithProviders(<NotasFiscaisPage />);
    await screen.findByText("Nenhuma nota lançada neste período");

    await userEvent.setup().click(screen.getByRole("button", { name: "Escolher período" }));
    fireEvent.change(screen.getByLabelText("De"), { target: { value: "2026-08-01" } });
    fireEvent.change(screen.getByLabelText("Até"), { target: { value: "2026-08-31" } });
    await userEvent.setup().click(screen.getByRole("button", { name: "Filtrar" }));

    await waitFor(() => expect(listNotasLancadas).toHaveBeenLastCalledWith({ de: "2026-08-01", ate: "2026-08-31" }));
  });

  it("lançadas: editar salva e avisa", async () => {
    const user = userEvent.setup();
    busca.aba = "lancadas";
    vi.mocked(listNotasPendentes).mockResolvedValue([]);
    vi.mocked(listNotasLancadas).mockResolvedValue([lancada()]);
    vi.mocked(editarLancamento).mockResolvedValue(undefined);
    renderWithProviders(<NotasFiscaisPage />);

    await user.click(await screen.findByRole("button", { name: "Editar" }));
    await user.clear(screen.getByLabelText("Número da nota"));
    await user.type(screen.getByLabelText("Número da nota"), "1043");
    await user.click(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() => expect(editarLancamento).toHaveBeenCalledWith(5, expect.objectContaining({ numero: "1043" })));
    expect(await screen.findByText("Alterações salvas")).toBeInTheDocument();
  });

  it("lançadas: desfazer lançamento pede o motivo e avisa que voltou para Pendentes", async () => {
    const user = userEvent.setup();
    busca.aba = "lancadas";
    vi.mocked(listNotasPendentes).mockResolvedValue([]);
    vi.mocked(listNotasLancadas).mockResolvedValue([lancada()]);
    vi.mocked(getNota).mockResolvedValue({ pedido: lancada(), historico: [] });
    vi.mocked(desfazerLancamento).mockResolvedValue(undefined);
    renderWithProviders(<NotasFiscaisPage />);

    await user.click(await screen.findByRole("button", { name: "Detalhes" }));
    await user.click(await screen.findByRole("button", { name: "Desfazer lançamento" }));
    await user.type(screen.getByLabelText("Motivo"), "Número errado");
    await user.click(screen.getByRole("button", { name: "Desfazer lançamento" }));

    await waitFor(() => expect(desfazerLancamento).toHaveBeenCalledWith(5, "Número errado"));
    expect(await screen.findByText("Nota voltou para Pendentes")).toBeInTheDocument();
  });
});
