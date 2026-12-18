import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test/render";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
const sessao = vi.hoisted(() => ({ atual: { user: { name: "Maria", perfil: 1 }, isLoading: false } }));
vi.mock("@/contexts/CurrentUserContext", () => ({ useCurrentUser: () => sessao.atual }));
const modais = vi.hoisted(() => ({ abrirEntrada: vi.fn(), abrirSaida: vi.fn() }));
vi.mock("@/components/veiculos/VeiculoModais", () => ({ useVeiculoModais: () => modais }));
vi.mock("@/components/patio/usePatio", () => ({
  usePatio: () => ({ data: [{ patioId: 7, placa: "HZB5188", modelo: "Onix" }] }),
}));

import { PaletaComandos } from "./PaletaComandos";

// jsdom não implementa <dialog>.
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
  modais.abrirEntrada.mockReset();
  modais.abrirSaida.mockReset();
  sessao.atual = { user: { name: "Maria", perfil: 1 }, isLoading: false };
});

function Host({ inicial = false }: { inicial?: boolean }) {
  const [aberta, setAberta] = useState(inicial);
  return <PaletaComandos aberta={aberta} onAbrir={() => setAberta(true)} onFechar={() => setAberta(false)} />;
}

const campo = () => screen.getByRole("combobox", { name: "Buscar ou ir para" });

describe("PaletaComandos", () => {
  it("fechada não mostra nada; Ctrl+K abre e Ctrl+K de novo fecha", () => {
    renderWithProviders(<Host />);
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();

    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(campo()).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("Cmd+K também abre, e K sem Ctrl não faz nada", () => {
    renderWithProviders(<Host />);

    fireEvent.keyDown(window, { key: "k" });
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: "K", metaKey: true });
    expect(campo()).toBeInTheDocument();
  });

  it("digitar filtra, as setas movem a seleção e Enter abre a tela", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Host inicial />);

    await user.type(campo(), "fat");
    expect(screen.getByRole("option", { name: /Faturas/ })).toHaveAttribute("aria-selected", "true");

    await user.clear(campo());
    await user.keyboard("{ArrowDown}");
    expect(screen.getAllByRole("option")[1]).toHaveAttribute("aria-selected", "true");

    await user.clear(campo());
    await user.type(campo(), "notas{Enter}");
    expect(push).toHaveBeenCalledWith("/notas-fiscais");
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("escolher a ação de Entrada ou Saída fecha a paleta e abre o modal", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Host inicial />);

    await user.click(screen.getByRole("option", { name: /Entrada de veículo/ }));
    expect(modais.abrirEntrada).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("a placa de um veículo do pátio leva ao ticket dele", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Host inicial />);

    await user.type(campo(), "hzb5{Enter}");
    expect(push).toHaveBeenCalledWith("/patio/7");
  });

  it("sem resultado avisa em texto", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Host inicial />);

    await user.type(campo(), "xyzxyz");
    expect(screen.getByRole("status")).toHaveTextContent("Nada encontrado");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });
});
