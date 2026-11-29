import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import type { PagamentoPixPedido } from "@/types/veiculo";

vi.mock("@/lib/api/services/patio", () => ({ solicitarPagamentoPix: vi.fn() }));

import { solicitarPagamentoPix } from "@/lib/api/services/patio";
import { usePagamentoPix } from "./usePagamentoPix";

const pedido: PagamentoPixPedido = {
  status: 1,
  valor: 5,
  cobreAte: "2026-11-24T13:26:00",
  copiaECola: "00020126580014BR.GOV.BCB.PIX",
  expiraEm: "2026-11-24T12:29:00",
  idPix: null,
};

function montar() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const invalidar = vi.spyOn(queryClient, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  return { invalidar, ...renderHook(() => usePagamentoPix("AB12CD34"), { wrapper }) };
}

describe("usePagamentoPix", () => {
  beforeEach(() => {
    vi.mocked(solicitarPagamentoPix).mockReset();
    vi.restoreAllMocks();
  });

  it("começa sem tela escolhida, sem pedido e sem erro", () => {
    const { result } = montar();
    expect(result.current).toMatchObject({ escolhida: null, pedido: null, gerando: false, erro: null });
  });

  it("gera o Pix, guarda o pedido e abre a tela do Pix", async () => {
    let resolver: (valor: PagamentoPixPedido) => void = () => {};
    vi.mocked(solicitarPagamentoPix).mockReturnValue(new Promise((resolve) => (resolver = resolve)));
    const push = vi.spyOn(window.history, "pushState");
    const { result } = montar();

    act(() => result.current.gerarPix());
    await waitFor(() => expect(result.current.gerando).toBe(true));
    act(() => resolver(pedido));
    await waitFor(() => expect(result.current.escolhida).toBe("pix"));

    expect(solicitarPagamentoPix).toHaveBeenCalledWith("AB12CD34");
    expect(result.current.pedido).toEqual(pedido);
    expect(result.current.gerando).toBe(false);
    expect(push).toHaveBeenCalledTimes(1);
  });

  it("gerar um novo código na tela do Pix não cria outra entrada no histórico", async () => {
    vi.mocked(solicitarPagamentoPix).mockResolvedValue(pedido);
    const push = vi.spyOn(window.history, "pushState");
    const { result } = montar();

    act(() => result.current.gerarPix());
    await waitFor(() => expect(result.current.escolhida).toBe("pix"));
    act(() => result.current.gerarPix());
    await waitFor(() => expect(solicitarPagamentoPix).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.gerando).toBe(false));

    expect(push).toHaveBeenCalledTimes(1);
  });

  it("o botão voltar do navegador leva da tela do Pix ao ticket", async () => {
    vi.mocked(solicitarPagamentoPix).mockResolvedValue(pedido);
    const { result } = montar();
    act(() => result.current.gerarPix());
    await waitFor(() => expect(result.current.escolhida).toBe("pix"));

    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(result.current.escolhida).toBe("ticket");
  });

  it("voltar pela tela volta pelo histórico quando a tela do Pix o usou", async () => {
    vi.mocked(solicitarPagamentoPix).mockResolvedValue(pedido);
    const voltarNoHistorico = vi.spyOn(window.history, "back").mockImplementation(() => {});
    const { result } = montar();
    act(() => result.current.gerarPix());
    await waitFor(() => expect(result.current.escolhida).toBe("pix"));

    act(() => result.current.voltar());
    expect(voltarNoHistorico).toHaveBeenCalledTimes(1);
  });

  it("voltar sem entrada no histórico apenas troca a tela", () => {
    const { result } = montar();
    act(() => result.current.voltar());
    expect(result.current.escolhida).toBe("ticket");
  });

  it("ver ticket troca para o ticket", () => {
    const { result } = montar();
    act(() => result.current.verTicket());
    expect(result.current.escolhida).toBe("ticket");
  });

  it("liberar o histórico sem entrada do Pix resolve na hora, sem voltar", async () => {
    const voltarNoHistorico = vi.spyOn(window.history, "back").mockImplementation(() => {});
    const { result } = montar();
    await expect(result.current.liberarHistorico()).resolves.toBeUndefined();
    expect(voltarNoHistorico).not.toHaveBeenCalled();
  });

  it("liberar o histórico com a tela do Pix volta uma entrada e resolve no popstate", async () => {
    vi.mocked(solicitarPagamentoPix).mockResolvedValue(pedido);
    const voltarNoHistorico = vi.spyOn(window.history, "back").mockImplementation(() => {});
    const { result } = montar();
    act(() => result.current.gerarPix());
    await waitFor(() => expect(result.current.escolhida).toBe("pix"));

    let liberado = false;
    const promessa = result.current.liberarHistorico().then(() => (liberado = true));
    expect(voltarNoHistorico).toHaveBeenCalledTimes(1);
    await Promise.resolve();
    expect(liberado).toBe(false);

    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    await promessa;
    expect(liberado).toBe(true);
  });

  it("liberar o histórico não espera para sempre se o navegador não avisar", async () => {
    vi.mocked(solicitarPagamentoPix).mockResolvedValue(pedido);
    vi.spyOn(window.history, "back").mockImplementation(() => {});
    const { result } = montar();
    act(() => result.current.gerarPix());
    await waitFor(() => expect(result.current.escolhida).toBe("pix"));

    vi.useFakeTimers();
    try {
      let liberado = false;
      const promessa = result.current.liberarHistorico().then(() => (liberado = true));
      await vi.advanceTimersByTimeAsync(499);
      expect(liberado).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      await promessa;
      expect(liberado).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it.each([
    ["validation", "indisponivel"],
    ["forbidden", "indisponivel"],
    ["server", "falha"],
    ["network", "falha"],
    ["rate_limited", "falha"],
  ] as const)("erro %s vira %s e não abre a tela do Pix", async (kind, esperado) => {
    vi.mocked(solicitarPagamentoPix).mockRejectedValue(new ApiError(kind));
    const { result } = montar();
    act(() => result.current.gerarPix());
    await waitFor(() => expect(result.current.erro).toBe(esperado));
    expect(result.current.escolhida).toBeNull();
    expect(result.current.pedido).toBeNull();
  });

  it("tentar de novo limpa o erro e funciona", async () => {
    vi.mocked(solicitarPagamentoPix).mockRejectedValueOnce(new ApiError("server")).mockResolvedValueOnce(pedido);
    const { result } = montar();
    act(() => result.current.gerarPix());
    await waitFor(() => expect(result.current.erro).toBe("falha"));
    act(() => result.current.gerarPix());
    await waitFor(() => expect(result.current.escolhida).toBe("pix"));
    expect(result.current.erro).toBeNull();
  });

  it("ticket inexistente refaz a consulta do comprovante", async () => {
    vi.mocked(solicitarPagamentoPix).mockRejectedValue(new ApiError("not_found", undefined, 404));
    const { result, invalidar } = montar();
    act(() => result.current.gerarPix());
    await waitFor(() => expect(invalidar).toHaveBeenCalledWith({ queryKey: ["comprovante", "AB12CD34"] }));
  });
});
