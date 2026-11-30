import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { TecladoProvider } from "@/components/teclado/TecladoProvider";
import { renderWithTheme } from "@/test/render";
import type { Turno } from "@/types/caixa";
import { ConferenciaTurno } from "./ConferenciaTurno";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

// jsdom não implementa <dialog>.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute("open");
  };
});

function turno(extra: Partial<Turno> = {}): Turno {
  return {
    turnoId: 7,
    caixaId: 2,
    usuarioId: 1,
    usuario: "Carlos",
    usuarioIdFechamento: null,
    dataHoraInicio: "2026-10-23T08:00:00",
    dataHoraFim: null,
    valorFundoCaixa: 100,
    status: 1,
    saldoCaixa: 1390.5,
    totalEntradas: null,
    totalSaidas: null,
    totalSaida: null,
    saldoCaixaInformado: null,
    totalDiferenca: null,
    observacao: null,
    disponivelSangria: null,
    formasPagamento: [
      { formaPagamento: 1, entradas: 320, saidas: 0, valorEsperado: 320, valorInformado: null, diferenca: null },
      { formaPagamento: 2, entradas: 800, saidas: 0, valorEsperado: 800, valorInformado: null, diferenca: null },
      { formaPagamento: 4, entradas: 270.5, saidas: 0, valorEsperado: 270.5, valorInformado: null, diferenca: null },
    ],
    ...extra,
  };
}

function renderizar(extra: Partial<Parameters<typeof ConferenciaTurno>[0]> = {}) {
  const onConfirmar = vi.fn();
  renderWithTheme(
    <TecladoProvider>
      <ConferenciaTurno
        tipo="passagem"
        titulo="Assumir turno"
        contextoPrefixo="Recebendo de"
        turno={turno()}
        rotuloConfirmar="Confirmar"
        rotuloEnviando="Confirmando…"
        pending={false}
        onConfirmar={onConfirmar}
        onClose={vi.fn()}
        {...extra}
      />
    </TecladoProvider>,
  );
  return { onConfirmar };
}

describe("ConferenciaTurno", () => {
  it("mostra os três campos com o esperado pelo sistema desde a abertura", () => {
    renderizar();

    expect(screen.getByLabelText("Fundo de caixa")).toBeInTheDocument();
    expect(screen.getByLabelText("Dinheiro recebido")).toBeInTheDocument();
    expect(screen.getByLabelText("Recebido maquininha (PIX + Cartão)")).toBeInTheDocument();
    expect(screen.getByLabelText("Fundo de caixa")).toHaveAccessibleDescription(/Esperado pelo sistema R\$\s100,00/);
    expect(screen.getByLabelText("Dinheiro recebido")).toHaveAccessibleDescription(/R\$\s320,00/);
    expect(screen.getByLabelText("Recebido maquininha (PIX + Cartão)")).toHaveAccessibleDescription(/R\$\s1\.070,50/);
    expect(screen.getByText(/Recebendo de Carlos · 08:00 →/)).toBeInTheDocument();
  });

  it("atualiza o total do turno e o total em caixa ao digitar", async () => {
    const user = userEvent.setup();
    renderizar();

    await user.type(screen.getByLabelText("Fundo de caixa"), "100");
    await user.type(screen.getByLabelText("Dinheiro recebido"), "320");
    await user.type(screen.getByLabelText("Recebido maquininha (PIX + Cartão)"), "1070,50");

    const totais = screen.getByRole("status");
    expect(totais).toHaveTextContent(/Total do turno\s*R\$\s1\.390,50/);
    expect(totais).toHaveTextContent(/Total em caixa \(com fundo\)\s*R\$\s1\.490,50/);
  });

  it("mostra falta em texto só quando o campo foi preenchido e difere do esperado", async () => {
    const user = userEvent.setup();
    renderizar();

    expect(screen.queryByText("Falta")).not.toBeInTheDocument();
    await user.type(screen.getByLabelText("Dinheiro recebido"), "300");
    expect(screen.getByText("Falta")).toBeInTheDocument();
  });

  it("envia a conferência por forma, somando a maquininha, e o fundo que fica na gaveta", async () => {
    const user = userEvent.setup();
    const { onConfirmar } = renderizar();

    await user.type(screen.getByLabelText("Fundo de caixa"), "100");
    await user.type(screen.getByLabelText("Dinheiro recebido"), "320");
    await user.type(screen.getByLabelText("Recebido maquininha (PIX + Cartão)"), "1070,50");
    await user.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(onConfirmar).toHaveBeenCalledTimes(1);
    const payload = onConfirmar.mock.calls[0][0];
    expect(payload.valorFundoCaixa).toBe(420);
    expect(payload.conferencias).toEqual([
      { formaPagamento: 1, valorInformado: 320 },
      { formaPagamento: 2, valorInformado: 800 },
      { formaPagamento: 4, valorInformado: 270.5 },
    ]);
  });

  it("campos vazios contam zero e o fundo vazio vai como null", async () => {
    const user = userEvent.setup();
    const { onConfirmar } = renderizar();

    await user.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(onConfirmar.mock.calls[0][0]).toMatchObject({ valorFundoCaixa: null });
  });

  it("recusa valor na maquininha quando o turno não teve forma eletrônica", async () => {
    const user = userEvent.setup();
    const semMaquininha = turno({ formasPagamento: [turno().formasPagamento[0]] });
    const { onConfirmar } = renderizar({ turno: semMaquininha });

    await user.type(screen.getByLabelText("Recebido maquininha (PIX + Cartão)"), "10");
    await user.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(await screen.findByText("Este turno não teve movimento em maquininha")).toBeInTheDocument();
    expect(onConfirmar).not.toHaveBeenCalled();
  });

  it("mostra erro da API e desabilita o envio enquanto pendente", () => {
    renderizar({ error: "O turno já é do usuário logado.", pending: true, rotuloEnviando: "Passando…" });

    expect(screen.getByRole("alert")).toHaveTextContent("O turno já é do usuário logado.");
    expect(screen.getByRole("button", { name: "Passando…" })).toBeDisabled();
  });
});
