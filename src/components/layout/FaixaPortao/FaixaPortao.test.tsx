import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test/render";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
const sessao = vi.hoisted(() => ({ atual: { user: { name: "Maria", perfil: 1 }, isLoading: false } }));
vi.mock("@/contexts/CurrentUserContext", () => ({ useCurrentUser: () => sessao.atual }));
const modais = vi.hoisted(() => ({ abrirEntrada: vi.fn(), abrirSaida: vi.fn(), abrirEntradaComPlaca: vi.fn(), abrirSaidaDireta: vi.fn() }));
vi.mock("@/components/veiculos/VeiculoModais", () => ({ useVeiculoModais: () => modais }));
const patio = vi.hoisted(() => ({ data: [{ placa: "ABC1D23" }, { placa: "HZB5188" }] as { placa: string }[] | undefined }));
vi.mock("@/components/patio/usePatio", () => ({ usePatio: () => patio }));
const vagas = vi.hoisted(() => ({ atual: { moto: 5, carro: 15 } as { moto: number; carro: number } | null }));
vi.mock("@/components/patio/useVagasPatio", () => ({ useVagasPatio: () => vagas.atual }));
const caixa = vi.hoisted(() => ({ atual: { aberto: true, carregando: false, erro: false } }));
vi.mock("@/components/caixa/useCaixa", () => ({ useCaixaAberto: () => caixa.atual }));

import { FaixaPortao, resumoVagas } from "./FaixaPortao";

beforeEach(() => {
  Object.values(modais).forEach((mock) => mock.mockReset());
  sessao.atual = { user: { name: "Maria", perfil: 1 }, isLoading: false };
  patio.data = [{ placa: "ABC1D23" }, { placa: "HZB5188" }];
  vagas.atual = { moto: 5, carro: 15 };
  caixa.atual = { aberto: true, carregando: false, erro: false };
});

const campo = () => screen.getByRole("textbox", { name: "Placa" });

describe("resumoVagas", () => {
  it("com vagas cadastradas diz quantas estão livres, sem passar de zero", () => {
    expect(resumoVagas(2, { moto: 5, carro: 15 })).toBe("18 vagas livres");
    expect(resumoVagas(19, { moto: 5, carro: 15 })).toBe("1 vaga livre");
    expect(resumoVagas(25, { moto: 5, carro: 15 })).toBe("0 vagas livres");
  });

  it("sem vagas cadastradas diz só quantos estão no pátio", () => {
    expect(resumoVagas(7, null)).toBe("7 no pátio");
  });
});

describe("FaixaPortao", () => {
  it("mostra o estado do dia: vagas livres e caixa aberto, que leva ao caixa", () => {
    renderWithProviders(<FaixaPortao />);

    expect(screen.getByText("18 vagas livres")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Caixa aberto/ })).toHaveAttribute("href", "/caixa");
  });

  it("caixa fechado é dito em texto, e quem não acessa o caixa nem o vê", () => {
    caixa.atual = { aberto: false, carregando: false, erro: false };
    const { unmount } = renderWithProviders(<FaixaPortao />);
    expect(screen.getByText("Caixa fechado")).toBeInTheDocument();
    unmount();

    sessao.atual = { user: { name: "Lia", perfil: 7 }, isLoading: false };
    renderWithProviders(<FaixaPortao />);
    expect(screen.queryByText(/Caixa/)).not.toBeInTheDocument();
  });

  it("o campo normaliza a placa em caixa alta e sem símbolos", async () => {
    const user = userEvent.setup();
    renderWithProviders(<FaixaPortao />);

    await user.type(campo(), "abc-1d23");
    expect(campo()).toHaveValue("ABC1D23");
  });

  it("o botão Entrada sem placa abre a entrada em branco", async () => {
    const user = userEvent.setup();
    renderWithProviders(<FaixaPortao />);

    await user.click(screen.getByRole("button", { name: "Entrada" }));
    expect(modais.abrirEntrada).toHaveBeenCalledTimes(1);
    expect(modais.abrirEntradaComPlaca).not.toHaveBeenCalled();
  });

  it("o botão Entrada abre sempre a entrada, mesmo com a placa de um veículo que já está no pátio", async () => {
    const user = userEvent.setup();
    renderWithProviders(<FaixaPortao />);

    await user.type(campo(), "HZB5188");
    await user.click(screen.getByRole("button", { name: "Entrada" }));
    expect(modais.abrirEntradaComPlaca).toHaveBeenCalledWith("HZB5188");
    expect(modais.abrirSaidaDireta).not.toHaveBeenCalled();
  });

  it("Enter com uma placa que não está no pátio abre a entrada já com ela, e limpa o campo", async () => {
    const user = userEvent.setup();
    renderWithProviders(<FaixaPortao />);

    await user.type(campo(), "QWE4R56{Enter}");
    expect(modais.abrirEntradaComPlaca).toHaveBeenCalledWith("QWE4R56");
    expect(campo()).toHaveValue("");
  });

  it("Enter com a placa de um veículo que está no pátio leva direto à saída dele", async () => {
    const user = userEvent.setup();
    renderWithProviders(<FaixaPortao />);

    await user.type(campo(), "HZB5188{Enter}");
    expect(modais.abrirSaidaDireta).toHaveBeenCalledWith({ tipo: "placa", valor: "HZB5188" });
    expect(modais.abrirEntradaComPlaca).not.toHaveBeenCalled();
  });

  it("o botão Saída com a placa de um veículo do pátio abre a saída direta; sem placa, a saída comum", async () => {
    const user = userEvent.setup();
    renderWithProviders(<FaixaPortao />);

    await user.click(screen.getByRole("button", { name: "Saída" }));
    expect(modais.abrirSaida).toHaveBeenCalledTimes(1);

    await user.type(campo(), "ABC1D23");
    await user.click(screen.getByRole("button", { name: "Saída" }));
    expect(modais.abrirSaidaDireta).toHaveBeenCalledWith({ tipo: "placa", valor: "ABC1D23" });
  });

  it("Enter com a placa incompleta marca o campo como inválido e não abre nada", async () => {
    const user = userEvent.setup();
    renderWithProviders(<FaixaPortao />);

    await user.type(campo(), "ABC1{Enter}");
    expect(campo()).toHaveAttribute("aria-invalid", "true");
    expect(modais.abrirEntrada).not.toHaveBeenCalled();
    expect(modais.abrirEntradaComPlaca).not.toHaveBeenCalled();

    await user.type(campo(), "D");
    expect(campo()).toHaveAttribute("aria-invalid", "false");
  });
});
