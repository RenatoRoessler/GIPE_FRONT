import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import type { PrecoView } from "@/types/preco";

vi.mock("@/lib/api/services/preco", () => ({ listAllPrecos: vi.fn() }));

import { listAllPrecos } from "@/lib/api/services/preco";
import { usePrecos } from "./usePrecos";

function preco(id: number, extra: Partial<PrecoView> = {}): PrecoView {
  return {
    rotatividadeId: id,
    empresaConveniadaId: null,
    descricao: `Tabela ${id}`,
    tipoRegra: 1,
    inicioVigencia: "2020-01-01T00:00:00",
    fimVigencia: null,
    toleranciaEntradaMinutos: 0,
    toleranciaAlteracaoFaixaMinutos: 0,
    periodoDiaria: 720,
    valorDiaria: 0,
    valorAdicionalDiaria: 0,
    ativo: true,
    regras: [],
    faixas: [],
    categorias: [],
    ...extra,
  };
}

const lista = (n: number) => Array.from({ length: n }, (_, index) => preco(index + 1));

function renderPrecos() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(() => usePrecos(), { wrapper });
}

beforeEach(() => {
  vi.mocked(listAllPrecos).mockReset();
});

describe("usePrecos", () => {
  it("começa carregando", async () => {
    let concluir: (value: PrecoView[]) => void = () => {};
    vi.mocked(listAllPrecos).mockReturnValue(new Promise((resolve) => (concluir = resolve)));
    const { result } = renderPrecos();
    expect(result.current).toEqual({ status: "carregando" });
    concluir([]);
    await waitFor(() => expect(result.current.status).toBe("pronto"));
  });

  it("entrega todas as tabelas de uma vez, sem refetch ao focar a janela", async () => {
    vi.mocked(listAllPrecos).mockResolvedValue(lista(45));
    const { result } = renderPrecos();
    await waitFor(() => expect(result.current.status).toBe("pronto"));
    window.dispatchEvent(new Event("focus"));
    expect(listAllPrecos).toHaveBeenCalledTimes(1);
    expect(result.current.status === "pronto" && result.current.todas).toHaveLength(45);
  });

  it("falha na carga devolve o erro e permite tentar de novo", async () => {
    vi.mocked(listAllPrecos).mockRejectedValueOnce(new ApiError("network"));
    const { result } = renderPrecos();
    await waitFor(() => expect(result.current.status).toBe("erro"));
    if (result.current.status === "erro") {
      expect(result.current.erro).toBe("Não foi possível conectar ao servidor.");
    }

    vi.mocked(listAllPrecos).mockResolvedValue(lista(2));
    if (result.current.status === "erro") {
      result.current.refetch();
    }
    await waitFor(() => expect(result.current.status).toBe("pronto"));
    expect(listAllPrecos).toHaveBeenCalledTimes(2);
  });
});
