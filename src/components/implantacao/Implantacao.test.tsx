import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { marcarConexaoDaImplantacao, retornoParaImplantacao } from "@/lib/implantacao";
import { renderWithProviders } from "@/test/render";

const configuracao = vi.hoisted(() => ({ getConfiguracao: vi.fn(), updateConfiguracao: vi.fn() }));
vi.mock("@/lib/api/services/configuracao", () => configuracao);
const precos = vi.hoisted(() => ({ listPrecos: vi.fn(), createPreco: vi.fn() }));
vi.mock("@/lib/api/services/preco", () => precos);
const navegacao = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => navegacao, useSearchParams: () => new URLSearchParams() }));
const onboarding = vi.hoisted(() => ({ getOnboarding: vi.fn(), marcarOnboardingVisualizado: vi.fn(), concluirImplantacao: vi.fn() }));
vi.mock("@/lib/api/services/onboarding", () => onboarding);
const sessao = vi.hoisted(() => ({ atual: { user: { perfil: 1 } } }));
vi.mock("@/contexts/CurrentUserContext", () => ({ useCurrentUser: () => sessao.atual }));

import { ImplantacaoGate } from "./ImplantacaoGate";
import { PassoPagamento } from "./PassoPagamento";
import { PassoPrecos } from "./PassoPrecos";
import { PassoRegras } from "./PassoRegras";

const GRAVADA = { modelo: true, cor: true, prisma: false, servicos: false, recebimentoDigital: true, gorjetaDigital: true, entradaDiretoCamera: false, alteradoPorId: null, alteradoEm: null };
const pagina = (items: unknown[]) => ({ items, totalPages: 1 });

beforeEach(() => {
  vi.clearAllMocks();
  window.sessionStorage.clear();
  sessao.atual = { user: { perfil: 1 } };
  precos.listPrecos.mockResolvedValue(pagina([]));
  precos.createPreco.mockResolvedValue(undefined);
  onboarding.getOnboarding.mockResolvedValue({ visualizado: true, dataVisualizacao: null, implantacao: true });
  onboarding.concluirImplantacao.mockResolvedValue(undefined);
  configuracao.getConfiguracao.mockResolvedValue(GRAVADA);
  configuracao.updateConfiguracao.mockResolvedValue(undefined);
});

describe("ImplantacaoGate", () => {
  it("leva o Administrador ao primeiro acesso quando o back marca implantacao", async () => {
    renderWithProviders(<ImplantacaoGate />);
    await waitFor(() => expect(navegacao.replace).toHaveBeenCalledWith("/implantacao"));
  });

  it("não redireciona quando implantacao está desligada", async () => {
    onboarding.getOnboarding.mockResolvedValue({ visualizado: true, dataVisualizacao: null, implantacao: false });
    renderWithProviders(<ImplantacaoGate />);
    await waitFor(() => expect(onboarding.getOnboarding).toHaveBeenCalled());
    expect(navegacao.replace).not.toHaveBeenCalled();
  });

  it("não redireciona outros perfis", async () => {
    sessao.atual = { user: { perfil: 2 } };
    renderWithProviders(<ImplantacaoGate />);
    await waitFor(() => expect(onboarding.getOnboarding).toHaveBeenCalled());
    expect(navegacao.replace).not.toHaveBeenCalled();
  });
});

describe("PassoPagamento", () => {
  it("desliga implantacao no back ao concluir", async () => {
    renderWithProviders(<PassoPagamento />);
    await userEvent.click(await screen.findByRole("button", { name: "Pular e abrir o pátio" }));
    await waitFor(() => expect(onboarding.concluirImplantacao).toHaveBeenCalled());
    expect(await screen.findByRole("button", { name: "Ir para o pátio" })).toBeInTheDocument();
  });

  it("mantém o fluxo aberto quando a chamada falha", async () => {
    onboarding.concluirImplantacao.mockRejectedValue(new ApiError("server"));
    renderWithProviders(<PassoPagamento />);
    await userEvent.click(await screen.findByRole("button", { name: "Pular e abrir o pátio" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ir para o pátio" })).not.toBeInTheDocument();
  });
});

describe("PassoRegras", () => {
  it("grava as regras sem alterar o resto", async () => {
    renderWithProviders(<PassoRegras />);
    await userEvent.click(await screen.findByRole("switch", { name: "Número do prisma" }));
    await userEvent.click(screen.getByRole("button", { name: "Salvar e continuar" }));

    await waitFor(() => expect(navegacao.push).toHaveBeenCalledWith("/implantacao?passo=precos"));
    expect(configuracao.updateConfiguracao).toHaveBeenCalledWith({ ...GRAVADA, prisma: true });
  });
});

describe("PassoPrecos", () => {
  const salvar = async () => userEvent.click(await screen.findByRole("button", { name: "Salvar tabela" }));

  it("cria a tabela para todos os dias e categorias, em minutos", async () => {
    renderWithProviders(<PassoPrecos />);
    await salvar();

    await waitFor(() => expect(precos.createPreco).toHaveBeenCalled());
    const enviado = precos.createPreco.mock.calls[0][0];
    expect(enviado.horarios).toHaveLength(7);
    expect(enviado.categorias).toEqual([99]);
    expect(enviado.info.periodoDiaria).toBe("720");
    expect(enviado.faixas.map((faixa: { minutosLimite: string }) => faixa.minutosLimite)).toEqual(["60", "120", "180", "240", "360"]);
  });

  it("não envia com campo inválido", async () => {
    renderWithProviders(<PassoPrecos />);
    await userEvent.clear(await screen.findByLabelText("Diária (R$)"));
    await salvar();
    expect(screen.getByText("Revise os campos destacados.")).toBeInTheDocument();
    expect(precos.createPreco).not.toHaveBeenCalled();
  });

  it("não avança quando salvar falha", async () => {
    precos.createPreco.mockRejectedValue(new ApiError("server"));
    renderWithProviders(<PassoPrecos />);
    await salvar();
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(navegacao.push).not.toHaveBeenCalled();
  });
});

describe("retornoParaImplantacao", () => {
  it("só desvia o retorno de uma conexão iniciada no primeiro acesso", () => {
    expect(retornoParaImplantacao("?recebimento=erro")).toBeNull();
    marcarConexaoDaImplantacao(true);
    expect(retornoParaImplantacao("?recebimento=erro")).toBe("/implantacao?recebimento=erro&passo=pagamento");
    expect(retornoParaImplantacao("")).toBeNull();
  });
});
