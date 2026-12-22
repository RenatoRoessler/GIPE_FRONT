import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/api/services/notaFiscal", () => ({
  listNotasPendentes: vi.fn(),
  listNotasLancadas: vi.fn(),
  getNota: vi.fn(),
  lancarNota: vi.fn(),
  editarLancamento: vi.fn(),
  desfazerLancamento: vi.fn(),
  descartarNota: vi.fn(),
  restaurarNota: vi.fn(),
}));

import { descartarNota, desfazerLancamento, getNota, lancarNota } from "@/lib/api/services/notaFiscal";
import { NOTA_DETALHE_KEY, NOTAS_LANCADAS_KEY, NOTAS_PENDENTES_KEY } from "./notasKeys";
import { useDescartarNota, useDesfazerLancamento, useDetalheNota, useLancarNota } from "./useNotas";

const dados = { numero: "1", dataEmissao: "2026-12-18", nome: "", documento: "", codigoVerificacao: "", chaveAcesso: "", pdf: null };

function montar() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const invalidar = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { wrapper, invalidar };
}

describe("useNotas", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lançar invalida pendentes, lançadas e detalhe", async () => {
    vi.mocked(lancarNota).mockResolvedValue(undefined);
    const { wrapper, invalidar } = montar();
    const { result } = renderHook(() => useLancarNota(), { wrapper });

    await act(() => result.current.mutateAsync({ id: 3, dados }));

    expect(lancarNota).toHaveBeenCalledWith(3, dados);
    const chaves = invalidar.mock.calls.map((chamada) => chamada[0]?.queryKey);
    expect(chaves).toEqual([NOTAS_PENDENTES_KEY, NOTAS_LANCADAS_KEY, NOTA_DETALHE_KEY]);
  });

  it("erro do back chega a quem chamou e as listas são refeitas mesmo assim", async () => {
    vi.mocked(descartarNota).mockRejectedValue(new Error("Pedido que não está pendente"));
    const { wrapper, invalidar } = montar();
    const { result } = renderHook(() => useDescartarNota(), { wrapper });

    await act(async () => {
      await expect(result.current.mutateAsync(3)).rejects.toThrow("não está pendente");
    });
    expect(invalidar).toHaveBeenCalled();
  });

  it("desfazer manda o motivo", async () => {
    vi.mocked(desfazerLancamento).mockResolvedValue(undefined);
    const { wrapper } = montar();
    const { result } = renderHook(() => useDesfazerLancamento(), { wrapper });

    await act(() => result.current.mutateAsync({ id: 3, motivo: "Número errado" }));
    expect(desfazerLancamento).toHaveBeenCalledWith(3, "Número errado");
  });

  it("o detalhe só consulta com um pedido escolhido", async () => {
    vi.mocked(getNota).mockResolvedValue({ pedido: {} as never, historico: [] });
    const { wrapper } = montar();
    const { result, rerender } = renderHook(({ id }: { id: number | null }) => useDetalheNota(id), { wrapper, initialProps: { id: null as number | null } });

    expect(getNota).not.toHaveBeenCalled();
    rerender({ id: 3 });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(getNota).toHaveBeenCalledWith(3);
  });
});
