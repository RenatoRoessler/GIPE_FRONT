import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithTheme } from "@/test/render";

const logout = vi.fn();
vi.mock("@/hooks/useLogout", () => ({ useLogout: () => logout }));
vi.mock("@/hooks/usePwaInstall", () => ({ usePwaInstall: () => ({ canInstall: false, showIosHint: false, install: vi.fn() }) }));
vi.mock("@/contexts/CurrentUserContext", () => ({ useCurrentUser: () => ({ user: { name: "Maria Souza", perfil: 1 }, isLoading: false }) }));
vi.mock("@/components/usuarios/AlterarSenhaModal", () => ({ AlterarSenhaModal: () => null }));
const alternarTema = vi.fn();
const tema = vi.hoisted(() => ({ modo: "light" as "light" | "dark" }));
vi.mock("@/contexts/ThemeModeContext", () => ({ useThemeMode: () => ({ mode: tema.modo, toggleThemeMode: alternarTema }) }));
const abrirTour = vi.fn();
vi.mock("@/components/onboarding", () => ({ useOnboardingTour: () => ({ abrirTour }) }));

import { UserMenu } from "./UserMenu";

beforeEach(() => {
  logout.mockReset();
  abrirTour.mockReset();
  alternarTema.mockReset();
  tema.modo = "light";
});

describe("UserMenu", () => {
  it("mostra as iniciais do usuário no botão", () => {
    renderWithTheme(<UserMenu />);

    expect(screen.getByRole("button", { name: "Menu do usuário" })).toHaveTextContent("MS");
  });

  it("Sair fecha o menu e encerra a sessão pelo hook", async () => {
    const user = userEvent.setup();
    renderWithTheme(<UserMenu />);

    await user.click(screen.getByRole("button", { name: "Menu do usuário" }));
    await user.click(screen.getByRole("menuitem", { name: "Sair" }));

    expect(logout).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("Repetir tour fecha o menu e reabre o tour de boas-vindas", async () => {
    const user = userEvent.setup();
    renderWithTheme(<UserMenu />);

    await user.click(screen.getByRole("button", { name: "Menu do usuário" }));
    await user.click(screen.getByRole("menuitem", { name: "Repetir tour" }));

    expect(abrirTour).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("Repetir tour fica entre Alterar senha e Sair, e é acessível pelo teclado", async () => {
    const user = userEvent.setup();
    renderWithTheme(<UserMenu />);

    await user.click(screen.getByRole("button", { name: "Menu do usuário" }));

    expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual(["Alterar senha", "Repetir tour", "Tema escuro", "Sair"]);

    screen.getByRole("menuitem", { name: "Repetir tour" }).focus();
    await user.keyboard("{Enter}");

    expect(abrirTour).toHaveBeenCalledTimes(1);
  });

  it("o tema alterna pelo menu (no celular o botão sai do cabeçalho) e o rótulo diz para qual tema vai", async () => {
    const user = userEvent.setup();
    const { unmount } = renderWithTheme(<UserMenu />);

    await user.click(screen.getByRole("button", { name: "Menu do usuário" }));
    await user.click(screen.getByRole("menuitem", { name: "Tema escuro" }));
    expect(alternarTema).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    unmount();

    tema.modo = "dark";
    renderWithTheme(<UserMenu />);
    await user.click(screen.getByRole("button", { name: "Menu do usuário" }));
    expect(screen.getByRole("menuitem", { name: "Tema claro" })).toBeInTheDocument();
  });
});
