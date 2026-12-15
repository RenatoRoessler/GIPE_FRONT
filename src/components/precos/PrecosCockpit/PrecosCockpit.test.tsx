import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { renderWithProviders } from "@/test/render";
import { TIPO_CATEGORIA, type PrecoView } from "@/types/preco";

// Endereço simulado: o router grava nele e quem lê o endereço é avisado, como no Next.
const nav = vi.hoisted(() => {
  let params = new URLSearchParams();
  const listeners = new Set<() => void>();
  return {
    get: () => params,
    set(url: string) {
      params = new URLSearchParams(url.includes("?") ? url.split("?")[1] : "");
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    push: vi.fn(),
    replace: vi.fn(),
  };
});

vi.mock("next/navigation", async () => {
  const { useSyncExternalStore } = await import("react");
  return {
    useRouter: () => ({
      replace: (url: string, opcoes?: unknown) => {
        nav.replace(url, opcoes);
        nav.set(url);
      },
      push: (url: string, opcoes?: unknown) => {
        nav.push(url, opcoes);
        if (url === "/precos" || url.startsWith("/precos?")) {
          nav.set(url);
        }
      },
    }),
    useSearchParams: () => useSyncExternalStore(nav.subscribe, nav.get, nav.get),
  };
});

vi.mock("@/lib/api/services/preco", () => ({ listAllPrecos: vi.fn(), updatePreco: vi.fn() }));
vi.mock("@/lib/api/services/conveniada", () => ({ listConveniadas: vi.fn().mockResolvedValue([]) }));

import { listAllPrecos } from "@/lib/api/services/preco";
import { PrecosCockpit, SAVED_MESSAGES } from "./PrecosCockpit";

function preco(id: number, descricao: string, extra: Partial<PrecoView> = {}): PrecoView {
  return {
    rotatividadeId: id,
    empresaConveniadaId: null,
    descricao,
    tipoRegra: 1,
    inicioVigencia: "2020-01-01T00:00:00",
    fimVigencia: null,
    toleranciaEntradaMinutos: 10,
    toleranciaAlteracaoFaixaMinutos: 0,
    periodoDiaria: 720,
    valorDiaria: 35,
    valorAdicionalDiaria: 1,
    ativo: true,
    regras: [],
    faixas: [{ minutosLimite: 60, valor: 10, percentualConveniada: null }],
    categorias: [TIPO_CATEGORIA.Todas],
    ...extra,
  };
}

const dia = (diaSemana: number) => ({ diaSemana, horaInicio: null, horaFim: null, dataInicio: null, dataFim: null, ativo: true });

const FINAL_DE_SEMANA = preco(1, "Final de Semana", { regras: [dia(1), dia(7)] });
const SEMANA = preco(2, "Dias úteis", { regras: [dia(2), dia(3)] });
const FARMACIA = preco(3, "Convênio Farmácia", { tipoRegra: 2, regras: [dia(2)] });
const SHOW = preco(4, "Show Arena", { tipoRegra: 4, inicioVigencia: "2099-12-19T16:00:00", fimVigencia: "2099-12-19T23:59:00", regras: [dia(7)] });
const TABELAS = [FINAL_DE_SEMANA, SEMANA, FARMACIA, SHOW];

beforeEach(() => {
  nav.push.mockReset();
  nav.replace.mockReset();
  nav.set("/precos");
  vi.mocked(listAllPrecos).mockReset().mockResolvedValue(TABELAS);
});

function irPara(url: string) {
  act(() => nav.set(url));
}

describe("PrecosCockpit: lista", () => {
  it("mostra as vigentes do primeiro tipo, com chips de tipo e a situação em texto", async () => {
    renderWithProviders(<PrecosCockpit />);

    expect(await screen.findByRole("button", { name: /Final de Semana/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Dias úteis/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Convênio Farmácia/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Padrão · 2" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Convênio · 1" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Vigentes" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("heading", { level: 1, name: "Gestão de Preços" })).toBeInTheDocument();
  });

  it("trocar o tipo mostra só as regras dele e grava no endereço", async () => {
    const user = userEvent.setup();
    renderWithProviders(<PrecosCockpit />);
    await screen.findByRole("button", { name: /Final de Semana/ });

    await user.click(screen.getByRole("button", { name: "Convênio · 1" }));

    expect(screen.getByRole("button", { name: /Convênio Farmácia/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Final de Semana/ })).not.toBeInTheDocument();
    expect(nav.replace).toHaveBeenCalledWith("/precos?tipo=convenio", { scroll: false });
  });

  it("trocar a situação mostra as regras dela e só os tipos que existem nela", async () => {
    const user = userEvent.setup();
    renderWithProviders(<PrecosCockpit />);
    await screen.findByRole("button", { name: /Final de Semana/ });

    await user.click(screen.getByRole("button", { name: "Agendadas" }));

    expect(screen.getByRole("button", { name: /Show Arena/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Evento · 1" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Padrão ·/ })).not.toBeInTheDocument();
  });

  it("situação sem nenhuma regra avisa", async () => {
    const user = userEvent.setup();
    renderWithProviders(<PrecosCockpit />);
    await screen.findByRole("button", { name: /Final de Semana/ });

    await user.click(screen.getByRole("button", { name: "Inativas" }));

    expect(screen.getByText("Nenhuma regra com essa situação.")).toBeInTheDocument();
  });

  it("avisa do conflito quando duas Padrão vigentes valem no mesmo dia e destaca os dias", async () => {
    vi.mocked(listAllPrecos).mockResolvedValue([FINAL_DE_SEMANA, preco(5, "Sábado especial", { regras: [dia(7)] })]);
    renderWithProviders(<PrecosCockpit />);

    const alerta = await screen.findByText("Conflito de preços");
    expect(alerta.parentElement).toHaveTextContent("Final de Semana e Sábado especial valem ao mesmo tempo em sábado.");
    expect(screen.getAllByRole("img", { name: /Em conflito: Sábado/ })).toHaveLength(2);
  });

  it("sem conflito não mostra o aviso", async () => {
    renderWithProviders(<PrecosCockpit />);
    await screen.findByRole("button", { name: /Final de Semana/ });
    expect(screen.queryByText("Conflito de preços")).not.toBeInTheDocument();
  });

  it("+ Nova regra abre o cadastro", async () => {
    renderWithProviders(<PrecosCockpit />);
    await screen.findByRole("button", { name: /Final de Semana/ });

    await userEvent.click(screen.getByRole("button", { name: "+ Nova regra" }));

    expect(nav.push).toHaveBeenCalledWith("/precos/novo", undefined);
  });
});

describe("PrecosCockpit: estados", () => {
  it("carregando mostra o esqueleto", () => {
    vi.mocked(listAllPrecos).mockReturnValue(new Promise(() => {}));
    renderWithProviders(<PrecosCockpit />);
    expect(screen.getByRole("status", { name: "Carregando preços" })).toBeInTheDocument();
  });

  it("erro mostra a mensagem e Tentar novamente busca de novo", async () => {
    vi.mocked(listAllPrecos).mockRejectedValueOnce(new ApiError("network"));
    renderWithProviders(<PrecosCockpit />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível carregar os preços.");
    await userEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));

    expect(await screen.findByRole("button", { name: /Final de Semana/ })).toBeInTheDocument();
    expect(listAllPrecos).toHaveBeenCalledTimes(2);
  });

  it("sem tabelas cadastradas oferece Nova regra", async () => {
    vi.mocked(listAllPrecos).mockResolvedValue([]);
    renderWithProviders(<PrecosCockpit />);

    expect(await screen.findByText("Nenhuma tabela de preço cadastrada.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Nova regra" }));
    expect(nav.push).toHaveBeenCalledWith("/precos/novo", undefined);
  });
});

describe("PrecosCockpit: detalhe", () => {
  it("tocar numa regra abre o detalhe e Tabelas de preço volta à lista com os filtros", async () => {
    const user = userEvent.setup();
    renderWithProviders(<PrecosCockpit />);
    await user.click(await screen.findByRole("button", { name: "Convênio · 1" }));

    await user.click(screen.getByRole("button", { name: /Convênio Farmácia/ }));

    expect(nav.push).toHaveBeenCalledWith("/precos?preco=3&tipo=convenio", { scroll: false });
    expect(await screen.findByRole("heading", { level: 2, name: "Convênio Farmácia" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Editar Convênio Farmácia" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 1, name: "Gestão de Preços" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Tabelas de preço/ }));

    expect(await screen.findByRole("heading", { level: 1, name: "Gestão de Preços" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Convênio · 1" })).toHaveAttribute("aria-pressed", "true");
  });

  it("o endereço com a tabela abre direto o detalhe, mesmo fora do filtro da lista", async () => {
    irPara("/precos?preco=4");
    renderWithProviders(<PrecosCockpit />);

    expect(await screen.findByRole("heading", { level: 2, name: "Show Arena" })).toBeInTheDocument();
    expect(screen.getByText("Agendada")).toBeInTheDocument();
  });

  it("tabela do endereço que não existe avisa e volta à lista", async () => {
    irPara("/precos?preco=99");
    renderWithProviders(<PrecosCockpit />);

    expect(await screen.findByText("Esta tabela de preço não existe mais.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Ver as tabelas" }));

    expect(await screen.findByRole("button", { name: /Final de Semana/ })).toBeInTheDocument();
  });

  it("depois de criar, abre a tabela de maior id e mostra o aviso", async () => {
    irPara("/precos?salvo=criado");
    renderWithProviders(<PrecosCockpit />);

    expect(await screen.findByRole("heading", { level: 2, name: "Show Arena" })).toBeInTheDocument();
    expect(screen.getByText(SAVED_MESSAGES.criado)).toBeInTheDocument();
  });

  it("depois de atualizar, mostra o aviso na tabela aberta", async () => {
    irPara("/precos?salvo=atualizado&preco=2");
    renderWithProviders(<PrecosCockpit />);

    const detalhe = await screen.findByRole("article");
    expect(within(detalhe).getByRole("heading", { level: 2, name: "Dias úteis" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText(SAVED_MESSAGES.atualizado)).toBeInTheDocument());
  });
});
