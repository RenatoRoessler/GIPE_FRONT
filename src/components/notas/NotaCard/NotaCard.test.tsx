import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderWithTheme } from "@/test/render";
import type { NotaFiscal } from "@/types/notaFiscal";
import { NotaCard } from "./NotaCard";

const HOJE = new Date(2026, 11, 22, 15, 0);

function nota(extra: Partial<NotaFiscal> = {}): NotaFiscal {
  return {
    notaFiscalId: 1,
    valor: 65,
    dataSolicitacao: "2026-12-18T18:39:13",
    dataLancamento: null,
    documento: "52998224725",
    nome: "Renata Prado",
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
    ...extra,
  };
}

function montar(props: Partial<React.ComponentProps<typeof NotaCard>> = {}) {
  const acoes = { onLancar: vi.fn(), onDetalhes: vi.fn(), onEditar: vi.fn() };
  renderWithTheme(<NotaCard nota={nota()} tipo="pendentes" hoje={HOJE} duplicada={false} {...acoes} {...props} />);
  return acoes;
}

describe("NotaCard", () => {
  it("pendente: título, valor, cliente, documento, pagamento, idade e ações", () => {
    const { onLancar, onDetalhes } = montar();
    expect(screen.getByRole("heading", { name: "RKD4F21 · Estacionamento" })).toBeInTheDocument();
    expect(screen.getByText("R$ 65,00")).toBeInTheDocument();
    expect(screen.getByText("Renata Prado")).toBeInTheDocument();
    expect(screen.getByText("CPF 529.982.247-25")).toBeInTheDocument();
    expect(screen.getByText(/Pago com Pix/)).toBeInTheDocument();
    expect(screen.getByText("há 4 dias")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Lançar nota" }));
    fireEvent.click(screen.getByRole("button", { name: "Detalhes" }));
    expect(onLancar).toHaveBeenCalled();
    expect(onDetalhes).toHaveBeenCalled();
  });

  it("sem nome nem documento mostra o e-mail e avisa que falta o CPF/CNPJ", () => {
    montar({ nota: nota({ nome: null, documento: null }) });
    expect(screen.getByText("renata@exemplo.com")).toBeInTheDocument();
    expect(screen.getByText("Nome não informado")).toBeInTheDocument();
    expect(screen.getByText("Sem CPF/CNPJ")).toBeInTheDocument();
  });

  it("sinaliza possível duplicada", () => {
    montar({ duplicada: true });
    expect(screen.getByText("Possível duplicada")).toBeInTheDocument();
  });

  it("lançada: número, emissão, etiqueta e Editar", () => {
    const { onEditar } = montar({ tipo: "lancadas", nota: nota({ numeroNfse: "1042", dataEmissaoNfse: "2026-12-18T12:00:00", dataLancamento: "2026-12-18T18:00:00" }) });
    expect(screen.getByText("1042")).toBeInTheDocument();
    expect(screen.getByText("Lançada")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Lançar nota" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    expect(onEditar).toHaveBeenCalled();
  });

  it("nota emitida pelo sistema não oferece editar", () => {
    montar({ tipo: "lancadas", nota: nota({ numeroNfse: "9", dataLancamento: "2026-12-18T18:00:00", nfseEmissaoGuid: "g" }) });
    expect(screen.queryByRole("button", { name: "Editar" })).toBeNull();
  });
});
