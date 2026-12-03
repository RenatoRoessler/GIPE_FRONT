import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test/render";

vi.mock("@/lib/api/services/mensalista", () => ({ consultarDocumento: vi.fn() }));

import { consultarDocumento } from "@/lib/api/services/mensalista";
import { AvisoDocumento } from "./AvisoDocumento";

beforeEach(() => vi.resetAllMocks());

describe("AvisoDocumento", () => {
  it("avisa quem já usa o documento e se tem acesso ao app", async () => {
    vi.mocked(consultarDocumento).mockResolvedValue({ mensalistas: [{ mensalistaId: 2, nome: "Maria" }], possuiAcessoApp: true });
    renderWithProviders(<AvisoDocumento documento="529.982.247-25" juridica={false} />);

    expect(await screen.findByRole("status")).toHaveTextContent("Documento já usado por Maria.");
    expect(screen.getByRole("status")).toHaveTextContent("Já tem acesso ao app");
    expect(consultarDocumento).toHaveBeenCalledWith("52998224725");
  });

  it("não consulta documento incompleto", async () => {
    renderWithProviders(<AvisoDocumento documento="529.982" juridica={false} />);

    await waitFor(() => expect(screen.queryByRole("status")).not.toBeInTheDocument());
    expect(consultarDocumento).not.toHaveBeenCalled();
  });
});
