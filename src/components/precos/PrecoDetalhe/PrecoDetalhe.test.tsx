import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { renderWithProviders } from "@/test/render";
import { TIPO_CATEGORIA, TIPO_REGRA, type PrecoView } from "@/types/preco";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, replace: vi.fn() }) }));
vi.mock("@/lib/api/services/preco", () => ({ updatePreco: vi.fn(), listAllPrecos: vi.fn() }));
vi.mock("@/lib/api/services/conveniada", () => ({
  listConveniadas: vi.fn().mockResolvedValue([{ empresaConveniadaId: 4, nomeFantasia: "Farmácia Vida", razaoSocial: "Farmácia Vida LTDA" }]),
}));

import { updatePreco } from "@/lib/api/services/preco";
import { ENCERRAR_ERRO_MESSAGE, PrecoDetalhe, TABELA_INEXISTENTE_MESSAGE, VIGENCIA_ENCERRADA_MESSAGE, type PrecoDetalheProps } from "./PrecoDetalhe";

// jsdom não implementa <dialog>: o diálogo só "abre" (e fica acessível) depois de showModal.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute("open");
  };
});

beforeEach(() => {
  push.mockReset();
  vi.mocked(updatePreco).mockReset().mockResolvedValue(undefined);
});

function preco(extra: Partial<PrecoView> = {}): PrecoView {
  return {
    rotatividadeId: 7,
    empresaConveniadaId: null,
    descricao: "Tarifa padrão rotativo",
    tipoRegra: TIPO_REGRA.Padrao,
    inicioVigencia: "2026-06-06T00:00:00",
    fimVigencia: null,
    toleranciaEntradaMinutos: 10,
    toleranciaAlteracaoFaixaMinutos: 5,
    periodoDiaria: 720,
    valorDiaria: 35,
    valorAdicionalDiaria: 1,
    ativo: true,
    regras: [{ diaSemana: 2, horaInicio: "06:00:00", horaFim: "22:00:00", dataInicio: null, dataFim: null, ativo: true }],
    faixas: [
      { minutosLimite: 60, valor: 10, percentualConveniada: null },
      { minutosLimite: 120, valor: 16, percentualConveniada: null },
    ],
    categorias: [TIPO_CATEGORIA.Todas],
    ...extra,
  };
}

function renderDetalhe(props: Partial<PrecoDetalheProps> = {}) {
  return renderWithProviders(<PrecoDetalhe estado="pronto" preco={preco()} {...props} />);
}

const aba = (nome: string) => screen.getByRole("tab", { name: nome });

describe("PrecoDetalhe: cabeçalho", () => {
  it("mostra nome, tipo e situação", () => {
    renderDetalhe();
    expect(screen.getByRole("heading", { level: 2, name: "Tarifa padrão rotativo" })).toBeInTheDocument();
    expect(screen.getByText("Padrão")).toBeInTheDocument();
    expect(screen.getByText("Vigente")).toBeInTheDocument();
  });

  it("Editar é um link para a edição da tabela", () => {
    renderDetalhe();
    expect(screen.getByRole("link", { name: "Editar Tarifa padrão rotativo" })).toHaveAttribute("href", "/precos/7/editar");
  });

  it("Tabelas de preço chama onVoltar", async () => {
    const onVoltar = vi.fn();
    renderDetalhe({ onVoltar });
    await userEvent.click(screen.getByRole("button", { name: /Tabelas de preço/ }));
    expect(onVoltar).toHaveBeenCalledTimes(1);
  });
});

describe("PrecoDetalhe: abas", () => {
  it("tem as quatro abas e abre em Tarifa", () => {
    renderDetalhe();
    expect(screen.getAllByRole("tab").map((item) => item.textContent)).toEqual(["Tarifa", "Semana", "Simular", "Info"]);
    expect(aba("Tarifa")).toHaveAttribute("aria-selected", "true");
  });

  it("Tarifa mostra tolerâncias, degraus, diária e adicional", () => {
    renderDetalhe();
    expect(screen.getByText("Tolerância de entrada").parentElement).toHaveTextContent("10 min");
    expect(screen.getByText("Troca de faixa").parentElement).toHaveTextContent("5 min");
    expect(screen.getByText("Todas as categorias")).toBeInTheDocument();
    expect(screen.getByText("Até 1 h").parentElement).toHaveTextContent("R$ 10,00");
    expect(screen.getByText("Até 2 h").parentElement).toHaveTextContent("R$ 16,00");
    expect(screen.getByText("Diária de 12 h").parentElement).toHaveTextContent("R$ 35,00");
    expect(screen.getByText(/por hora extra/)).toHaveTextContent("R$ 1,00");
  });

  it("Tarifa de convênio mostra o valor cheio e o do conveniado", () => {
    renderDetalhe({
      preco: preco({
        tipoRegra: TIPO_REGRA.Convenio,
        faixas: [{ minutosLimite: 60, valor: 10, percentualConveniada: 30 }],
      }),
    });
    expect(screen.getByText("Cheio")).toBeInTheDocument();
    expect(screen.getByText("Conveniado")).toBeInTheDocument();
    expect(screen.getByText("R$ 10,00")).toBeInTheDocument();
    expect(screen.getByText("R$ 7,00")).toBeInTheDocument();
  });

  it("Semana mostra os sete dias", async () => {
    renderDetalhe();
    await userEvent.click(aba("Semana"));
    expect(screen.getByRole("list", { name: "Horários de cobrança por dia da semana" })).toBeInTheDocument();
    expect(screen.getByText("06:00–22:00")).toBeInTheDocument();
  });

  it("Simular mostra o simulador com o aviso de estimativa", async () => {
    renderDetalhe();
    await userEvent.click(aba("Simular"));
    expect(screen.getByRole("heading", { name: "Simular cobrança" })).toBeInTheDocument();
    expect(screen.getByText("Estimativa. O valor real é calculado no momento da saída.")).toBeInTheDocument();
  });

  it("Info mostra os dados cadastrais e a empresa conveniada pelo nome", async () => {
    renderDetalhe({ preco: preco({ tipoRegra: TIPO_REGRA.Convenio, empresaConveniadaId: 4 }) });
    await userEvent.click(aba("Info"));
    expect(screen.getByText("Tipo de regra").parentElement).toHaveTextContent("Convênio");
    expect(screen.getByText("Vigência").parentElement).toHaveTextContent("06/06/2026 → sem fim");
    expect(screen.getByText("Dias e horários").parentElement).toHaveTextContent("Seg 06:00–22:00");
    expect(screen.getByText("Categorias permitidas").parentElement).toHaveTextContent("Todas as categorias");
    expect(await screen.findByText("Farmácia Vida")).toBeInTheDocument();
  });
});

describe("PrecoDetalhe: menu de ações", () => {
  it("Duplicar abre o cadastro preenchido com a tabela", async () => {
    renderDetalhe();
    await userEvent.click(screen.getByRole("button", { name: "Mais ações" }));
    await userEvent.click(screen.getByRole("button", { name: "Duplicar" }));
    expect(push).toHaveBeenCalledWith("/precos/novo?copiarDe=7");
  });

  it("Encerrar vigência só existe para tabela vigente", async () => {
    renderDetalhe({ preco: preco({ fimVigencia: "2026-08-31T00:00:00" }) });
    await userEvent.click(screen.getByRole("button", { name: "Mais ações" }));
    expect(screen.getByRole("button", { name: "Duplicar" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Encerrar vigência" })).not.toBeInTheDocument();
  });

  it("Esc fecha o menu", async () => {
    renderDetalhe();
    const botao = screen.getByRole("button", { name: "Mais ações" });
    await userEvent.click(botao);
    expect(botao).toHaveAttribute("aria-expanded", "true");
    await userEvent.keyboard("{Escape}");
    expect(botao).toHaveAttribute("aria-expanded", "false");
    expect(botao).toHaveFocus();
  });
});

describe("PrecoDetalhe: encerrar vigência", () => {
  async function pedirEncerramento() {
    const user = userEvent.setup();
    renderDetalhe();
    await user.click(screen.getByRole("button", { name: "Mais ações" }));
    await user.click(screen.getByRole("button", { name: "Encerrar vigência" }));
    return user;
  }

  it("pede confirmação e, ao confirmar, grava o fim da vigência com os demais dados", async () => {
    const user = await pedirEncerramento();
    expect(updatePreco).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Encerrar vigência" }));

    await waitFor(() => expect(updatePreco).toHaveBeenCalledTimes(1));
    const [id, valores] = vi.mocked(updatePreco).mock.calls[0];
    expect(id).toBe(7);
    expect(valores.info.descricao).toBe("Tarifa padrão rotativo");
    expect(valores.info.fimVigencia).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(await screen.findByText(VIGENCIA_ENCERRADA_MESSAGE)).toBeInTheDocument();
  });

  it("cancelar não grava nada", async () => {
    const user = await pedirEncerramento();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(updatePreco).not.toHaveBeenCalled();
  });

  it("falha ao gravar avisa o usuário", async () => {
    vi.mocked(updatePreco).mockRejectedValue(new ApiError("server", "Erro no servidor.", 500));
    const user = await pedirEncerramento();
    await user.click(screen.getByRole("button", { name: "Encerrar vigência" }));
    expect(await screen.findByText(ENCERRAR_ERRO_MESSAGE)).toBeInTheDocument();
  });
});

describe("PrecoDetalhe: estados", () => {
  it("carregando mostra o esqueleto", () => {
    renderWithProviders(<PrecoDetalhe estado="carregando" />);
    expect(screen.getByRole("status", { name: "Carregando tabela de preço" })).toBeInTheDocument();
  });

  it("tabela que não existe mais avisa e oferece o caminho de volta", async () => {
    const onVoltar = vi.fn();
    renderWithProviders(<PrecoDetalhe estado="inexistente" onVoltar={onVoltar} />);
    expect(screen.getByText(TABELA_INEXISTENTE_MESSAGE)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Ver as tabelas" }));
    expect(onVoltar).toHaveBeenCalledTimes(1);
  });
});
