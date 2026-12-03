import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test/render";
import { LoginUnico } from "./LoginUnico";

let searchParams = new URLSearchParams();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => searchParams,
}));
vi.mock("@/contexts/ThemeModeContext", () => ({ useThemeMode: () => ({ mode: "light", toggleThemeMode: vi.fn() }) }));
vi.mock("@/lib/rememberedLogin", () => ({
  clearRememberedLogin: vi.fn(),
  loadRememberedLogin: vi.fn(() => Promise.resolve(null)),
  saveRememberedLogin: vi.fn(),
}));

beforeEach(() => {
  searchParams = new URLSearchParams();
});

describe("LoginUnico", () => {
  it("começa na equipe e troca para o mensalista", async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginUnico />);

    expect(screen.getByRole("heading", { name: "Área da equipe" })).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /Lembrar CPF/ })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Sou mensalista" }));

    expect(screen.getByRole("radio", { name: "Pessoa jurídica" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Esqueci a senha" })).toHaveAttribute("href", "/mensalista/esqueci-senha");
    expect(screen.queryByRole("checkbox", { name: /Lembrar CPF/ })).not.toBeInTheDocument();
  });

  it("do mensalista dá para voltar à equipe", async () => {
    searchParams = new URLSearchParams("tipo=mensalista");
    const user = userEvent.setup();
    renderWithProviders(<LoginUnico />);

    await user.click(screen.getByRole("button", { name: "Sou da equipe do estacionamento" }));

    expect(screen.getByRole("heading", { name: "Área da equipe" })).toBeInTheDocument();
  });

  it("vindo da área do mensalista, já abre nele com o aviso", () => {
    searchParams = new URLSearchParams("tipo=mensalista&senha=redefinida");
    renderWithProviders(<LoginUnico />);

    expect(screen.getByRole("heading", { name: "Área do mensalista" })).toBeInTheDocument();
    expect(screen.getByText("Senha redefinida. Entre com a nova senha.")).toBeInTheDocument();
  });
});
