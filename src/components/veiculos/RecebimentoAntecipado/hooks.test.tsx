import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CAIXA_KEY } from "@/components/caixa/useCaixa";
import { PATIO_QUERY_KEY } from "@/components/patio/patioKeys";
import { ApiError } from "@/lib/api/errors";

vi.mock("@/lib/api/services/recebimentoAntecipado", () => ({
  consultarTabelaAntecipado: vi.fn(),
  registrarPagamentoAntecipado: vi.fn(),
}));

import { consultarTabelaAntecipado, registrarPagamentoAntecipado } from "@/lib/api/services/recebimentoAntecipado";
import { usePagamentoAntecipado } from "./usePagamentoAntecipado";
import { TABELA_ANTECIPADO_KEY, useTabelaAntecipado } from "./useTabelaAntecipado";

function criar() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, wrapper };
}

beforeEach(() => vi.clearAllMocks());

describe("useTabelaAntecipado", () => {
  const entrada = { patioId: 16, dataHoraEntrada: "2026-12-21T17:20:29" };

  it("consulta a tabela do veículo e guarda com a chave do pátio", async () => {
    const tabela = { patioId: 16, descricao: null, faixas: [] };
    vi.mocked(consultarTabelaAntecipado).mockResolvedValue(tabela);
    const { queryClient, wrapper } = criar();
    const { result } = renderHook(() => useTabelaAntecipado(entrada), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual(tabela));
    expect(consultarTabelaAntecipado).toHaveBeenCalledWith(16, "2026-12-21T17:20:29", expect.any(AbortSignal));
    expect(queryClient.getQueryState([TABELA_ANTECIPADO_KEY, 16])).toBeDefined();
  });

  it("expõe o erro da consulta", async () => {
    vi.mocked(consultarTabelaAntecipado).mockRejectedValue(new ApiError("server"));
    const { wrapper } = criar();
    const { result } = renderHook(() => useTabelaAntecipado(entrada), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

describe("usePagamentoAntecipado", () => {
  it("registra o pagamento e atualiza o pátio e o caixa", async () => {
    vi.mocked(registrarPagamentoAntecipado).mockResolvedValue(undefined);
    const { queryClient, wrapper } = criar();
    const invalidar = vi.spyOn(queryClient, "invalidateQueries");
    const { result } = renderHook(() => usePagamentoAntecipado(16), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ valor: 10, formaPagamento: 2 });
    });
    expect(registrarPagamentoAntecipado).toHaveBeenCalledWith(16, { valor: 10, formaPagamento: 2 });
    expect(invalidar).toHaveBeenCalledWith({ queryKey: PATIO_QUERY_KEY });
    expect(invalidar).toHaveBeenCalledWith({ queryKey: CAIXA_KEY });
  });

  it("em caso de erro não atualiza nada e expõe o erro", async () => {
    vi.mocked(registrarPagamentoAntecipado).mockRejectedValue(new ApiError("forbidden"));
    const { queryClient, wrapper } = criar();
    const invalidar = vi.spyOn(queryClient, "invalidateQueries");
    const { result } = renderHook(() => usePagamentoAntecipado(16), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ valor: 10, formaPagamento: 2 }).catch(() => undefined);
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(invalidar).not.toHaveBeenCalled();
  });
});
