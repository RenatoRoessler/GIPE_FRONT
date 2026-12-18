import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test/render";
import type { PatioVeiculo } from "@/types/patio";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
const sessao = vi.hoisted(() => ({ atual: { user: { name: "Beto", perfil: 4 }, isLoading: false } }));
vi.mock("@/contexts/CurrentUserContext", () => ({ useCurrentUser: () => sessao.atual }));
const modais = vi.hoisted(() => ({ abrirEntrada: vi.fn(), abrirSaida: vi.fn(), abrirEntradaComPlaca: vi.fn(), abrirSaidaDireta: vi.fn() }));
vi.mock("@/components/veiculos/VeiculoModais", () => ({ useVeiculoModais: () => modais }));
const patio = vi.hoisted(() => ({ atual: {} as Record<string, unknown> }));
vi.mock("@/components/patio/usePatio", () => ({ usePatio: () => patio.atual }));
const vagas = vi.hoisted(() => ({ atual: { moto: 2, carro: 8 } as { moto: number; carro: number } | null }));
vi.mock("@/components/patio/useVagasPatio", () => ({ useVagasPatio: () => vagas.atual }));
const caixa = vi.hoisted(() => ({ atual: { aberto: true, carregando: false, erro: false } }));
vi.mock("@/components/caixa/useCaixa", () => ({ useCaixaAberto: () => caixa.atual }));

import { BALCAO_LIMITE, BalcaoPage } from "./BalcaoPage";

function veiculo(placa: string, minutos: number, patioId: number): PatioVeiculo {
  return {
    patioId,
    placa,
    categoria: 2,
    modelo: "Onix",
    cor: "Azul",
    codigoTicket: patioId,
    sequencial: patioId,
    mensalista: false,
    dataHoraEntrada: "2026-12-18T10:00:00",
    minutosPermanencia: minutos,
    permanencia: `${minutos}min`,
    rotatividadeDescricao: null,
    usuarioEntrada: null,
    token: null,
    prisma: null,
  };
}

function comPatio(lista: PatioVeiculo[]) {
  patio.atual = { data: lista, isPending: false, isError: false };
}

beforeEach(() => {
  Object.values(modais).forEach((mock) => mock.mockReset());
  sessao.atual = { user: { name: "Beto", perfil: 4 }, isLoading: false };
  vagas.atual = { moto: 2, carro: 8 };
  caixa.atual = { aberto: true, carregando: false, erro: false };
  comPatio([veiculo("AAA1A11", 30, 1), veiculo("BBB2B22", 200, 2), veiculo("CCC3C33", 90, 3)]);
});

describe("BalcaoPage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("mostra a placa, Entrada e Saída, as vagas livres e o caixa", () => {
    renderWithProviders(<BalcaoPage />);

    expect(screen.getByRole("heading", { name: "Balcão" })).toBeInTheDocument();
    expect(screen.getByLabelText("Placa")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Entrada" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Saída" })).toBeInTheDocument();
    expect(screen.getByText("7 vagas livres")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Caixa/ })).toHaveAttribute("href", "/caixa");
    expect(screen.getByText("Aberto")).toBeInTheDocument();
  });

  it("lista o pátio com quem está há mais tempo primeiro, e cada veículo leva ao seu ticket", () => {
    renderWithProviders(<BalcaoPage />);

    expect(screen.getByText("No pátio · 3")).toBeInTheDocument();
    const links = screen.getAllByRole("link", { name: /Ver ticket do veículo/ });
    expect(links.map((link) => link.getAttribute("aria-label")?.match(/veículo (\w+)/)?.[1])).toEqual(["BBB2B22", "CCC3C33", "AAA1A11"]);
    expect(links[0]).toHaveAttribute("href", "/patio/2");
  });

  it("mostra só os primeiros e leva ao Pátio para ver todos", () => {
    comPatio(Array.from({ length: BALCAO_LIMITE + 3 }, (_, indice) => veiculo(`ZZZ${indice}A00`, indice, indice + 1)));
    renderWithProviders(<BalcaoPage />);

    expect(screen.getAllByRole("link", { name: /Ver ticket do veículo/ })).toHaveLength(BALCAO_LIMITE);
    expect(screen.getByRole("link", { name: `Ver todos os ${BALCAO_LIMITE + 3} no Pátio` })).toHaveAttribute("href", "/patio");
  });

  it("pátio vazio, carregando e com erro têm o seu estado", () => {
    comPatio([]);
    const { unmount } = renderWithProviders(<BalcaoPage />);
    expect(screen.getByText("Nenhum veículo no pátio agora.")).toBeInTheDocument();
    unmount();

    patio.atual = { data: undefined, isPending: true, isError: false };
    const carregando = renderWithProviders(<BalcaoPage />);
    expect(screen.getByRole("status", { name: "Carregando o pátio" })).toBeInTheDocument();
    carregando.unmount();

    patio.atual = { data: undefined, isPending: false, isError: true };
    renderWithProviders(<BalcaoPage />);
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar o pátio");
  });

  it("Enter com a placa de um veículo do pátio vai à saída; com outra, à entrada já preenchida", async () => {
    const user = userEvent.setup();
    renderWithProviders(<BalcaoPage />);

    await user.type(screen.getByLabelText("Placa"), "BBB2B22{Enter}");
    expect(modais.abrirSaidaDireta).toHaveBeenCalledWith({ tipo: "placa", valor: "BBB2B22" });

    await user.type(screen.getByLabelText("Placa"), "QWE4R56{Enter}");
    expect(modais.abrirEntradaComPlaca).toHaveBeenCalledWith("QWE4R56");
  });

  it("placa incompleta mostra o erro em texto e não abre nada", async () => {
    const user = userEvent.setup();
    renderWithProviders(<BalcaoPage />);

    await user.type(screen.getByLabelText("Placa"), "ABC{Enter}");
    expect(screen.getByText("Informe a placa completa, com 7 caracteres.")).toBeInTheDocument();
    expect(screen.getByLabelText("Placa")).toHaveAttribute("aria-invalid", "true");
    expect(modais.abrirEntrada).not.toHaveBeenCalled();
    expect(modais.abrirEntradaComPlaca).not.toHaveBeenCalled();
  });

  it("quem não acessa o caixa não vê o indicador dele", () => {
    sessao.atual = { user: { name: "Ana", perfil: 7 }, isLoading: false };
    renderWithProviders(<BalcaoPage />);

    expect(screen.queryByRole("link", { name: /Caixa/ })).not.toBeInTheDocument();
  });

  it("em aparelho de toque a placa usa o teclado do Murel e o campo não pega foco sozinho", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({ matches: query.includes("pointer: coarse"), media: query, addEventListener: () => {}, removeEventListener: () => {} })),
    );
    renderWithProviders(<BalcaoPage />);

    expect(screen.getByLabelText("Placa")).toHaveAttribute("inputmode", "none");
    expect(screen.getByLabelText("Placa")).not.toHaveFocus();
  });

  it("no computador o campo já abre com o foco, para digitar a placa direto", () => {
    renderWithProviders(<BalcaoPage />);

    expect(screen.getByLabelText("Placa")).toHaveFocus();
  });
});
