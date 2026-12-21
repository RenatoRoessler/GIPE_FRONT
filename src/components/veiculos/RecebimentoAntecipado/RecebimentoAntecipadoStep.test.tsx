import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { renderWithProviders } from "@/test/render";
import type { TabelaAntecipado } from "@/types/recebimentoAntecipado";
import { FORMAS_SAIDA } from "../saida";
import type { MeiosPagamento } from "../useMeiosPagamento";

vi.mock("@/lib/api/services/recebimentoAntecipado", () => ({
  consultarTabelaAntecipado: vi.fn(),
  registrarPagamentoAntecipado: vi.fn(),
}));
vi.mock("../useMeiosPagamento", () => ({ useMeiosPagamento: vi.fn() }));

import { consultarTabelaAntecipado, registrarPagamentoAntecipado } from "@/lib/api/services/recebimentoAntecipado";
import { useMeiosPagamento } from "../useMeiosPagamento";
import { RecebimentoAntecipadoStep } from "./RecebimentoAntecipadoStep";

const entrada = { patioId: 16, placa: "VER2H37", sequencial: 8395, dataHoraEntrada: "2026-12-21T17:20:29" };

const faixa = (minutos: number, valor: number, extra = {}) => ({
  minutos,
  valor,
  diaria: false,
  horaLimite: `${String(17 + minutos / 60).padStart(2, "0")}:20`,
  proximoDia: false,
  ...extra,
});

const TABELA: TabelaAntecipado = {
  patioId: 16,
  descricao: null,
  faixas: [
    faixa(60, 5),
    faixa(120, 10),
    faixa(180, 15),
    faixa(240, 20),
    faixa(300, 25),
    faixa(360, 30),
    { minutos: 720, valor: 40, diaria: true, horaLimite: "05:20", proximoDia: true },
  ],
};

const opcoes = (...labels: string[]) => FORMAS_SAIDA.filter((item) => labels.includes(item.label));
const TODOS: MeiosPagamento = { status: "pronto", opcoes: opcoes("Dinheiro", "Crédito", "Débito", "Pix") };
const forma = (label: string) => FORMAS_SAIDA.find((item) => item.label === label)!.value;
const semEspacoEspecial = (texto: string | null) => (texto ?? "").replace(/\u00a0/g, " ");

function renderizar(props: Partial<React.ComponentProps<typeof RecebimentoAntecipadoStep>> = {}) {
  const handlers = { onVoltar: vi.fn(), onRecebido: vi.fn(), onEnviandoChange: vi.fn() };
  renderWithProviders(<RecebimentoAntecipadoStep entrada={entrada} {...handlers} {...props} />);
  return handlers;
}

const botaoReceber = () => screen.findByRole("button", { name: /^Receber R\$/ });
const periodos = () => within(screen.getByRole("group", { name: "Por quanto tempo?" })).getAllByRole("radio");

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(consultarTabelaAntecipado).mockResolvedValue(TABELA);
  vi.mocked(registrarPagamentoAntecipado).mockResolvedValue(undefined);
  vi.mocked(useMeiosPagamento).mockReturnValue(TODOS);
});

describe("RecebimentoAntecipadoStep", () => {
  it("mostra o ticket, a placa e as 7 faixas com os valores", async () => {
    renderizar();
    expect(await botaoReceber()).toBeInTheDocument();
    expect(screen.getByText("Nº 8395")).toBeInTheDocument();
    expect(screen.getByText("VER2H37")).toBeInTheDocument();
    expect(periodos()).toHaveLength(7);
    expect(screen.getByRole("radio", { name: /Diária, R\$\s40,00/ })).toBeInTheDocument();
  });

  it("vem com a faixa de 2h e o Pix selecionados e o botão com o valor", async () => {
    renderizar();
    const botao = await botaoReceber();
    expect(semEspacoEspecial(botao.textContent)).toBe("Receber R$ 10,00 no Pix");
    expect(screen.getByRole("radio", { name: /Até 2 horas/ })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Pix" })).toBeChecked();
    expect(screen.getByText("Pode sair até 19:20")).toBeInTheDocument();
  });

  it("trocar o período e a forma atualiza o resumo, o aviso e o botão", async () => {
    renderizar();
    await botaoReceber();
    await userEvent.click(screen.getByRole("radio", { name: /Até 3 horas/ }));
    await userEvent.click(screen.getByRole("radio", { name: "Dinheiro" }));
    expect(semEspacoEspecial((await botaoReceber()).textContent)).toBe("Receber R$ 15,00 em dinheiro");
    expect(screen.getAllByText("Pode sair até 20:20").length).toBeGreaterThan(0);
    expect(screen.getByText(/Se passar das 20:20/)).toBeInTheDocument();
  });

  it("na diária avisa que o limite é no dia seguinte", async () => {
    renderizar();
    await botaoReceber();
    await userEvent.click(screen.getByRole("radio", { name: /Diária/ }));
    expect(screen.getByText("Pode sair até 05:20 de amanhã")).toBeInTheDocument();
    expect(screen.getByText(/Se passar das 05:20 de amanhã/)).toBeInTheDocument();
  });

  it("sem Pix na empresa começa pela primeira forma aceita", async () => {
    vi.mocked(useMeiosPagamento).mockReturnValue({ status: "pronto", opcoes: opcoes("Crédito", "Débito") });
    renderizar();
    expect(semEspacoEspecial((await botaoReceber()).textContent)).toBe("Receber R$ 10,00 no crédito");
  });

  it("envia o valor da faixa e o código da forma e confirma o recebimento", async () => {
    const { onRecebido } = renderizar();
    await botaoReceber();
    await userEvent.click(screen.getByRole("radio", { name: /Até 3 horas/ }));
    await userEvent.click(screen.getByRole("radio", { name: "Débito" }));
    await userEvent.click(await botaoReceber());
    await waitFor(() => expect(onRecebido).toHaveBeenCalledTimes(1));
    expect(registrarPagamentoAntecipado).toHaveBeenCalledWith(16, { valor: 15, formaPagamento: Number(forma("Débito")) });
    expect(onRecebido).toHaveBeenCalledWith({ valor: 15, forma: forma("Débito"), limite: "Pode sair até 20:20" });
  });

  it("trava tudo enquanto envia e não aceita um segundo toque", async () => {
    let concluir: () => void = () => {};
    vi.mocked(registrarPagamentoAntecipado).mockReturnValue(new Promise<void>((resolve) => (concluir = resolve)));
    const { onEnviandoChange, onVoltar } = renderizar();
    await userEvent.click(await botaoReceber());

    const enviando = await screen.findByRole("button", { name: "Registrando recebimento…" });
    expect(enviando).toBeDisabled();
    expect(screen.getByRole("button", { name: "Voltar" })).toBeDisabled();
    expect(periodos()[0]).toBeDisabled();
    await userEvent.click(enviando);
    await userEvent.click(screen.getByRole("button", { name: "Voltar" }));
    expect(onVoltar).not.toHaveBeenCalled();
    expect(registrarPagamentoAntecipado).toHaveBeenCalledTimes(1);
    expect(onEnviandoChange).toHaveBeenLastCalledWith(true);

    concluir();
    await waitFor(() => expect(onEnviandoChange).toHaveBeenLastCalledWith(false));
  });

  it("em caso de erro mostra a mensagem, mantém as escolhas e deixa tentar de novo", async () => {
    vi.mocked(registrarPagamentoAntecipado).mockRejectedValueOnce(new ApiError("forbidden"));
    const { onRecebido } = renderizar();
    await botaoReceber();
    await userEvent.click(screen.getByRole("radio", { name: /Até 3 horas/ }));
    await userEvent.click(await botaoReceber());

    expect(await screen.findByRole("alert")).toHaveTextContent("Você não tem permissão para realizar esta ação.");
    expect(onRecebido).not.toHaveBeenCalled();
    expect(screen.getByRole("radio", { name: /Até 3 horas/ })).toBeChecked();

    await userEvent.click(await botaoReceber());
    await waitFor(() => expect(onRecebido).toHaveBeenCalledTimes(1));
    expect(registrarPagamentoAntecipado).toHaveBeenCalledTimes(2);
  });

  it("na falta de resposta pede para conferir o caixa antes de tentar de novo", async () => {
    vi.mocked(registrarPagamentoAntecipado).mockRejectedValueOnce(new ApiError("timeout"));
    renderizar();
    await userEvent.click(await botaoReceber());
    expect(await screen.findByRole("alert")).toHaveTextContent("Confira o caixa antes de tentar de novo.");
  });

  it("volta sem registrar pagamento", async () => {
    const { onVoltar } = renderizar();
    await botaoReceber();
    await userEvent.click(screen.getByRole("button", { name: "Voltar" }));
    expect(onVoltar).toHaveBeenCalledTimes(1);
    expect(registrarPagamentoAntecipado).not.toHaveBeenCalled();
  });

  it("enquanto carrega a tabela mostra o aguarde e não deixa receber", () => {
    vi.mocked(consultarTabelaAntecipado).mockReturnValue(new Promise(() => {}));
    renderizar();
    expect(screen.getByRole("status", { name: "Carregando valores" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Receber" })).toBeDisabled();
  });

  it("se a tabela falhar explica e oferece tentar de novo", async () => {
    vi.mocked(consultarTabelaAntecipado).mockRejectedValueOnce(new ApiError("server"));
    renderizar();
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível carregar os valores. Tente de novo.");
    expect(screen.getByRole("button", { name: "Receber" })).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(await botaoReceber()).toBeInTheDocument();
  });

  it("tabela sem períodos não deixa receber", async () => {
    vi.mocked(consultarTabelaAntecipado).mockResolvedValue({ ...TABELA, faixas: [] });
    renderizar();
    expect(await screen.findByRole("alert")).toHaveTextContent("não tem períodos");
    expect(screen.getByRole("button", { name: "Receber" })).toBeDisabled();
  });

  it("sem formas de pagamento ativas não deixa receber", async () => {
    vi.mocked(useMeiosPagamento).mockReturnValue({ status: "vazio" });
    renderizar();
    expect(await screen.findByText(/Nenhum meio de pagamento configurado/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Receber" })).toBeDisabled();
  });

  it("falha ao carregar as formas oferece tentar de novo", async () => {
    const refetch = vi.fn();
    vi.mocked(useMeiosPagamento).mockReturnValue({ status: "erro", mensagem: "Falhou", refetch });
    renderizar();
    await userEvent.click(await screen.findByRole("button", { name: "Tentar novamente" }));
    expect(refetch).toHaveBeenCalled();
  });

  it("com uma só forma aceita explica por que não há escolha", async () => {
    vi.mocked(useMeiosPagamento).mockReturnValue({ status: "pronto", opcoes: opcoes("Dinheiro") });
    renderizar();
    await botaoReceber();
    expect(screen.getByText("Único meio de pagamento aceito pela empresa.")).toBeInTheDocument();
  });
});
