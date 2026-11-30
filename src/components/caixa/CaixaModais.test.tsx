import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { renderWithProviders } from "@/test/render";
import type { Turno } from "@/types/caixa";

vi.mock("@/contexts/CurrentUserContext", () => ({
  useCurrentUser: () => ({ user: { name: "Maria", perfil: 4 }, isLoading: false }),
}));
vi.mock("@/lib/api/services/caixa", () => ({
  listTurnos: vi.fn(),
  registrarSangria: vi.fn(),
  passarTurno: vi.fn(),
  fecharCaixa: vi.fn(),
  abrirCaixa: vi.fn(),
}));

import { fecharCaixa, listTurnos, passarTurno, registrarSangria } from "@/lib/api/services/caixa";
import { FecharCaixaModal } from "./FecharCaixaModal";
import { PassarTurnoModal } from "./PassarTurnoModal";
import { SangriaModal } from "./SangriaModal";

// jsdom não implementa <dialog>.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute("open");
  };
});

function turnoBase(extra: Partial<Turno> = {}): Turno {
  return {
    turnoId: 7,
    caixaId: 2,
    usuarioId: 1,
    usuario: "Maria",
    usuarioIdFechamento: null,
    dataHoraInicio: "2026-10-23T08:00:00",
    dataHoraFim: null,
    valorFundoCaixa: 100,
    status: 1,
    saldoCaixa: 400,
    totalEntradas: 450,
    totalSaidas: 50,
    totalSaida: null,
    saldoCaixaInformado: null,
    totalDiferenca: null,
    observacao: null,
    disponivelSangria: 300,
    formasPagamento: [
      { formaPagamento: 1, entradas: 300, saidas: 0, valorEsperado: 300, valorInformado: null, diferenca: null },
      { formaPagamento: 2, entradas: 150, saidas: 50, valorEsperado: 100, valorInformado: null, diferenca: null },
    ],
    ...extra,
  };
}

const props = () => ({ onClose: vi.fn(), onSuccess: vi.fn() });

beforeEach(() => {
  vi.resetAllMocks();
});

describe("SangriaModal", () => {
  it("mostra o que pode retirar e que o fundo fica, sem falar em troco padrão", () => {
    renderWithProviders(<SangriaModal turno={turnoBase()} {...props()} />);

    const dica = screen.getByText(/Pode retirar:/);
    expect(dica).toHaveTextContent("R$ 300,00");
    expect(dica).toHaveTextContent("R$ 100,00");
    expect(dica).toHaveTextContent("sempre fica na gaveta");
    expect(document.body.textContent?.toLowerCase()).not.toContain("troco");
  });

  it("impede valor acima do disponível e mostra o limite", async () => {
    const user = userEvent.setup();
    renderWithProviders(<SangriaModal turno={turnoBase()} {...props()} />);

    await user.type(screen.getByLabelText("Valor"), "500");
    await user.type(screen.getByLabelText("Motivo"), "Cofre");
    await user.click(screen.getByRole("button", { name: "Registrar retirada" }));

    expect(await screen.findByText(/O valor passa do que pode ser retirado \(R\$\s300,00\)/)).toBeInTheDocument();
    expect(registrarSangria).not.toHaveBeenCalled();
  });

  it("envia valor e motivo", async () => {
    vi.mocked(registrarSangria).mockResolvedValue(undefined);
    const user = userEvent.setup();
    renderWithProviders(<SangriaModal turno={turnoBase()} {...props()} />);

    await user.type(screen.getByLabelText("Valor"), "80,50");
    await user.type(screen.getByLabelText("Motivo"), "Recolhimento");
    await user.click(screen.getByRole("button", { name: "Registrar retirada" }));

    await waitFor(() => expect(registrarSangria).toHaveBeenCalled());
    expect(vi.mocked(registrarSangria).mock.calls[0][0]).toEqual({ valor: 80.5, observacao: "Recolhimento" });
  });

  it("mostra a mensagem que a API devolveu no erro de regra de negócio", async () => {
    vi.mocked(registrarSangria).mockRejectedValue(new ApiError("validation", "Valor acima do disponível para sangria."));
    const user = userEvent.setup();
    renderWithProviders(<SangriaModal turno={turnoBase()} {...props()} />);

    await user.type(screen.getByLabelText("Valor"), "10");
    await user.type(screen.getByLabelText("Motivo"), "x");
    await user.click(screen.getByRole("button", { name: "Registrar retirada" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Valor acima do disponível para sangria.");
  });
});

describe("PassarTurnoModal", () => {
  it("mostra fundo, dinheiro e maquininha com o esperado pelo sistema", () => {
    renderWithProviders(<PassarTurnoModal turno={turnoBase()} {...props()} />);

    expect(screen.getByRole("dialog", { name: "Assumir turno" })).toBeInTheDocument();
    expect(screen.getByLabelText("Fundo de caixa")).toHaveAccessibleDescription(/R\$\s100,00/);
    expect(screen.getByLabelText("Dinheiro recebido")).toHaveAccessibleDescription(/R\$\s300,00/);
    expect(screen.getByLabelText("Recebido maquininha (PIX + Cartão)")).toHaveAccessibleDescription(/R\$\s100,00/);
  });

  it("envia o fundo que fica na gaveta (fundo + dinheiro) e a conferência por forma", async () => {
    vi.mocked(passarTurno).mockResolvedValue(undefined);
    const user = userEvent.setup();
    renderWithProviders(<PassarTurnoModal turno={turnoBase()} {...props()} />);

    await user.type(screen.getByLabelText("Fundo de caixa"), "100");
    await user.type(screen.getByLabelText("Dinheiro recebido"), "40");
    await user.type(screen.getByLabelText("Recebido maquininha (PIX + Cartão)"), "100");
    await user.click(screen.getByRole("button", { name: "Confirmar" }));

    await waitFor(() => expect(passarTurno).toHaveBeenCalled());
    const corpo = vi.mocked(passarTurno).mock.calls[0][0];
    expect(corpo.valorFundoCaixa).toBe(140);
    expect(corpo).not.toHaveProperty("valorInicial");
    expect(corpo.conferencias).toEqual([
      { formaPagamento: 1, valorInformado: 40 },
      { formaPagamento: 2, valorInformado: 100 },
    ]);
  });

  it("envia fundo nulo quando o campo fica vazio", async () => {
    vi.mocked(passarTurno).mockResolvedValue(undefined);
    const user = userEvent.setup();
    renderWithProviders(<PassarTurnoModal turno={turnoBase()} {...props()} />);

    await user.click(screen.getByRole("button", { name: "Confirmar" }));

    await waitFor(() => expect(passarTurno).toHaveBeenCalled());
    expect(vi.mocked(passarTurno).mock.calls[0][0].valorFundoCaixa).toBeNull();
  });

  it("depois de passar mostra o resumo do turno encerrado, com quem assume", async () => {
    vi.mocked(passarTurno).mockResolvedValue(undefined);
    vi.mocked(listTurnos).mockResolvedValue([
      turnoBase({ dataHoraFim: "2026-10-23T12:00:00", saldoCaixaInformado: 390, totalDiferenca: -10 }),
      turnoBase({ turnoId: 8, usuario: "Maria" }),
    ]);
    const user = userEvent.setup();
    const { onClose, onSuccess } = props();
    renderWithProviders(<PassarTurnoModal turno={turnoBase()} onClose={onClose} onSuccess={onSuccess} />);

    await user.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(await screen.findByRole("dialog", { name: "Turno passado" })).toBeInTheDocument();
    expect(screen.getByText(/assume Maria/)).toBeInTheDocument();
    expect(onSuccess).toHaveBeenCalledWith("Turno passado.");
    expect(onClose).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Concluir" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("se o turno encerrado não aparecer na lista, fecha o modal como antes", async () => {
    vi.mocked(passarTurno).mockResolvedValue(undefined);
    vi.mocked(listTurnos).mockResolvedValue([turnoBase()]);
    const user = userEvent.setup();
    const { onClose, onSuccess } = props();
    renderWithProviders(<PassarTurnoModal turno={turnoBase()} onClose={onClose} onSuccess={onSuccess} />);

    await user.click(screen.getByRole("button", { name: "Confirmar" }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(onSuccess).toHaveBeenCalledWith("Turno passado.");
  });

  it("se a lista de turnos falhar, a passagem já feita fecha o modal sem erro", async () => {
    vi.mocked(passarTurno).mockResolvedValue(undefined);
    vi.mocked(listTurnos).mockRejectedValue(new ApiError("server"));
    const user = userEvent.setup();
    const { onClose } = props();
    renderWithProviders(<PassarTurnoModal turno={turnoBase()} onClose={onClose} onSuccess={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Confirmar" }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("mostra a mensagem da API quando o turno já é do usuário", async () => {
    vi.mocked(passarTurno).mockRejectedValue(new ApiError("validation", "O turno já é do usuário logado."));
    const user = userEvent.setup();
    renderWithProviders(<PassarTurnoModal turno={turnoBase()} {...props()} />);

    await user.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("O turno já é do usuário logado.");
  });
});

describe("FecharCaixaModal", () => {
  it("mostra os mesmos campos da passagem, com o esperado pelo sistema", () => {
    renderWithProviders(<FecharCaixaModal turno={turnoBase()} {...props()} />);

    expect(screen.getByRole("dialog", { name: "Fechar caixa" })).toBeInTheDocument();
    expect(screen.getByLabelText("Fundo de caixa")).toHaveAccessibleDescription(/R\$\s100,00/);
    expect(screen.getByLabelText("Dinheiro recebido")).toHaveAccessibleDescription(/R\$\s300,00/);
    expect(screen.getByLabelText("Recebido maquininha (PIX + Cartão)")).toHaveAccessibleDescription(/R\$\s100,00/);
  });

  it("fecha com conferências, fundo contado e observação", async () => {
    vi.mocked(fecharCaixa).mockResolvedValue(turnoBase({ dataHoraFim: "2026-10-23T18:00:00", saldoCaixaInformado: 390, totalDiferenca: -10 }));
    const user = userEvent.setup();
    renderWithProviders(<FecharCaixaModal turno={turnoBase()} {...props()} />);

    await user.type(screen.getByLabelText("Dinheiro recebido"), "290");
    await user.type(screen.getByLabelText("Recebido maquininha (PIX + Cartão)"), "100");
    await user.type(screen.getByLabelText("Fundo de caixa"), "100");
    await user.type(screen.getByLabelText("Observação (opcional)"), "fim do dia");
    await user.click(screen.getByRole("button", { name: "Fechar caixa" }));

    await waitFor(() => expect(fecharCaixa).toHaveBeenCalled());
    expect(vi.mocked(fecharCaixa).mock.calls[0][0]).toEqual({
      conferencias: [
        { formaPagamento: 1, valorInformado: 290 },
        { formaPagamento: 2, valorInformado: 100 },
      ],
      valorFundoCaixa: 100,
      observacao: "fim do dia",
    });
    expect(await screen.findByText("Caixa fechado")).toBeInTheDocument();
  });

  it("sem fundo contado envia null", async () => {
    vi.mocked(fecharCaixa).mockResolvedValue(turnoBase());
    const user = userEvent.setup();
    renderWithProviders(<FecharCaixaModal turno={turnoBase()} {...props()} />);

    await user.click(screen.getByRole("button", { name: "Fechar caixa" }));

    await waitFor(() => expect(fecharCaixa).toHaveBeenCalled());
    expect(vi.mocked(fecharCaixa).mock.calls[0][0]).toMatchObject({ valorFundoCaixa: null });
  });

  it("o campo não aceita sinal negativo: o valor digitado vira positivo", () => {
    renderWithProviders(<FecharCaixaModal turno={turnoBase()} {...props()} />);

    fireEvent.change(screen.getByLabelText("Fundo de caixa"), { target: { value: "-5" } });

    expect(screen.getByLabelText("Fundo de caixa")).toHaveValue("5");
  });

  it("mostra a mensagem da API quando não há caixa aberto", async () => {
    vi.mocked(fecharCaixa).mockRejectedValue(new ApiError("validation", "Não há caixa aberto."));
    const user = userEvent.setup();
    renderWithProviders(<FecharCaixaModal turno={turnoBase()} {...props()} />);

    await user.click(screen.getByRole("button", { name: "Fechar caixa" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Não há caixa aberto.");
  });
});
