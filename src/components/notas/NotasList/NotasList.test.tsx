import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { renderWithTheme } from "@/test/render";
import type { NotaFiscal } from "@/types/notaFiscal";
import { NotasList, type NotasListProps } from "./NotasList";

const HOJE = new Date(2026, 11, 22, 15, 0);

function nota(extra: Partial<NotaFiscal> = {}): NotaFiscal {
  return {
    notaFiscalId: 1,
    valor: 100,
    dataSolicitacao: "2026-12-18T10:00:00",
    dataLancamento: null,
    documento: "52998224725",
    nome: "Maria",
    email: "maria@exemplo.com",
    placa: "HZB5188",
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

function renderLista(props: Partial<NotasListProps> = {}) {
  const data = props.data ?? [nota()];
  const acoes = { onRetry: vi.fn(), onLimparFiltros: vi.fn(), onLancar: vi.fn(), onDetalhes: vi.fn(), onEditar: vi.fn() };
  renderWithTheme(
    <NotasList tipo="pendentes" data={data} visiveis={data} filtrando={false} hoje={HOJE} isPending={false} isError={false} error={null} isFetching={false} {...acoes} {...props} />,
  );
  return acoes;
}

describe("NotasList", () => {
  it("carregando mostra o esqueleto anunciado", () => {
    renderLista({ data: undefined, visiveis: [], isPending: true });
    expect(screen.getByRole("status", { name: "Carregando notas" })).toBeInTheDocument();
  });

  it("mostra um card por nota", () => {
    renderLista({ data: [nota({ notaFiscalId: 1 }), nota({ notaFiscalId: 2, placa: "BTZ7A90", servico: "Lavagem" })] });
    expect(screen.getAllByRole("article")).toHaveLength(2);
  });

  it("o resumo traz o total em destaque, a quantidade e a ordem", () => {
    renderLista({ data: [nota({ notaFiscalId: 1, valor: 100 }), nota({ notaFiscalId: 2, valor: 50.5 })] });
    const resumo = screen.getByRole("status");
    expect(resumo).toHaveTextContent(/R\$\s150,50/);
    expect(resumo).toHaveTextContent("2 notas pendentes, mais antigas primeiro");
  });

  it("pendentes: as mais antigas primeiro", () => {
    renderLista({
      data: [
        nota({ notaFiscalId: 1, nome: "Nova", dataSolicitacao: "2026-12-22T10:00:00" }),
        nota({ notaFiscalId: 2, nome: "Antiga", dataSolicitacao: "2026-12-20T10:00:00" }),
      ],
    });
    const nomes = screen.getAllByRole("article").map((card) => card.textContent ?? "");
    expect(nomes[0]).toContain("Antiga");
    expect(nomes[1]).toContain("Nova");
  });

  it("marca como possível duplicada só nas pendentes", () => {
    const duplicadas = [nota({ notaFiscalId: 1, dataSolicitacao: "2026-12-22T10:12:00" }), nota({ notaFiscalId: 2, dataSolicitacao: "2026-12-22T10:15:00" })];
    renderLista({ data: duplicadas });
    expect(screen.getAllByText("Possível duplicada")).toHaveLength(2);
  });

  it("pendentes vazias: Tudo em dia", () => {
    renderLista({ data: [], visiveis: [] });
    expect(screen.getByText("Tudo em dia")).toBeInTheDocument();
  });

  it("lançadas vazias: sugere outro período", () => {
    renderLista({ tipo: "lancadas", data: [], visiveis: [] });
    expect(screen.getByText("Nenhuma nota lançada neste período")).toBeInTheDocument();
    expect(screen.getByText("Escolha outro período.")).toBeInTheDocument();
  });

  it("busca sem resultado: Nada encontrado com Limpar filtros", () => {
    const { onLimparFiltros } = renderLista({ data: [nota()], visiveis: [], filtrando: true });
    expect(screen.getByText("Nada encontrado")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(onLimparFiltros).toHaveBeenCalled();
  });

  it("erro mostra a mensagem e tenta de novo", () => {
    const { onRetry } = renderLista({ data: undefined, visiveis: [], isError: true, error: new ApiError("server", "Falhou.", 500) });
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar as notas pendentes.");
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(onRetry).toHaveBeenCalled();
  });

  it("403 mostra só o aviso de permissão", () => {
    renderLista({ data: undefined, visiveis: [], isError: true, error: new ApiError("forbidden", undefined, 403) });
    expect(screen.getByText("Você não tem permissão para acessar esta página.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Tentar novamente" })).toBeNull();
  });

  it("as ações do card chegam a quem usa a lista", () => {
    const { onLancar } = renderLista();
    fireEvent.click(screen.getByRole("button", { name: "Lançar nota" }));
    expect(onLancar).toHaveBeenCalledWith(expect.objectContaining({ notaFiscalId: 1 }));
  });
});
