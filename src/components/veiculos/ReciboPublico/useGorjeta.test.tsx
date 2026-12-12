import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import type { GorjetaEscolhida, PagamentoPixPedido } from "@/types/veiculo";

vi.mock("@/lib/api/services/gorjeta", () => ({ escolherGorjeta: vi.fn() }));

import { escolherGorjeta } from "@/lib/api/services/gorjeta";
import { useGorjeta } from "./useGorjeta";

const pedido: PagamentoPixPedido = { status: 1, valor: 2, cobreAte: null, copiaECola: "000201", expiraEm: "2026-12-12T10:30:00", idPix: null };
const comPix: GorjetaEscolhida = { gorjetaId: 7, pedido };

function montar() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const invalidar = vi.spyOn(queryClient, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  return { invalidar, ...renderHook(() => useGorjeta("ABCD234EFG"), { wrapper }) };
}

describe("useGorjeta", () => {
  beforeEach(() => {
    vi.mocked(escolherGorjeta).mockReset();
    vi.restoreAllMocks();
  });

  it("começa no recibo, sem pedido e sem erro", () => {
    const { result } = montar();
    expect(result.current).toMatchObject({ tela: "recibo", pedido: null, gerando: false, erro: null });
  });

  it("escolhe o valor, guarda o Pix, abre a tela do Pix e relê o recibo", async () => {
    vi.mocked(escolherGorjeta).mockResolvedValue(comPix);
    const push = vi.spyOn(window.history, "pushState");
    const { result, invalidar } = montar();

    act(() => result.current.escolher(2));
    await waitFor(() => expect(result.current.tela).toBe("pix"));

    expect(escolherGorjeta).toHaveBeenCalledWith("ABCD234EFG", 2);
    expect(result.current.pedido).toEqual(pedido);
    expect(push).toHaveBeenCalledTimes(1);
    expect(invalidar).toHaveBeenCalledWith({ queryKey: ["recibo", "ABCD234EFG"] });
  });

  it("sem Pix na resposta, fica no recibo e avisa que falta a conta de recebimento", async () => {
    vi.mocked(escolherGorjeta).mockResolvedValue({ gorjetaId: 7, pedido: null });
    const { result } = montar();

    act(() => result.current.escolher(2));
    await waitFor(() => expect(result.current.erro).toBe("sem-conta"));
    expect(result.current.tela).toBe("recibo");
    expect(result.current.pedido).toBeNull();
  });

  it("ignora um segundo envio enquanto o primeiro não termina", async () => {
    vi.mocked(escolherGorjeta).mockReturnValue(new Promise(() => {}));
    const { result } = montar();

    act(() => result.current.escolher(2));
    await waitFor(() => expect(result.current.gerando).toBe(true));
    act(() => result.current.escolher(2));
    expect(escolherGorjeta).toHaveBeenCalledTimes(1);
  });

  it.each([
    [new ApiError("validation", undefined, 400), "indisponivel"],
    [new ApiError("rate_limited", undefined, 429), "limite"],
    [new ApiError("server", undefined, 500), "falha"],
    [new ApiError("network"), "falha"],
  ] as const)("classifica %o como %s", async (falha, esperado) => {
    vi.mocked(escolherGorjeta).mockRejectedValue(falha);
    const { result } = montar();

    act(() => result.current.escolher(2));
    await waitFor(() => expect(result.current.erro).toBe(esperado));
    expect(result.current.tela).toBe("recibo");
  });

  it("recibo inexistente (404) relê o recibo para a página mostrar 'não encontrado'", async () => {
    vi.mocked(escolherGorjeta).mockRejectedValue(new ApiError("not_found", undefined, 404));
    const { result, invalidar } = montar();

    act(() => result.current.escolher(2));
    await waitFor(() => expect(result.current.erro).toBe("falha"));
    expect(invalidar).toHaveBeenCalledWith({ queryKey: ["recibo", "ABCD234EFG"] });
  });

  it("limpa o erro ao tentar de novo e pelo limparErro", async () => {
    vi.mocked(escolherGorjeta).mockRejectedValueOnce(new ApiError("server", undefined, 500)).mockResolvedValueOnce(comPix);
    const { result } = montar();

    act(() => result.current.escolher(2));
    await waitFor(() => expect(result.current.erro).toBe("falha"));
    act(() => result.current.limparErro());
    expect(result.current.erro).toBeNull();

    act(() => result.current.escolher(2));
    await waitFor(() => expect(result.current.tela).toBe("pix"));
    expect(result.current.erro).toBeNull();
  });

  it("voltar usa o histórico do navegador e o popstate leva de volta ao recibo", async () => {
    vi.mocked(escolherGorjeta).mockResolvedValue(comPix);
    const voltar = vi.spyOn(window.history, "back").mockImplementation(() => {});
    const { result } = montar();

    act(() => result.current.escolher(2));
    await waitFor(() => expect(result.current.tela).toBe("pix"));

    act(() => result.current.voltar());
    expect(voltar).toHaveBeenCalledTimes(1);
    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(result.current.tela).toBe("recibo");
  });

  it("gerar outro Pix na tela do Pix não cria outra entrada no histórico", async () => {
    vi.mocked(escolherGorjeta).mockResolvedValue(comPix);
    const push = vi.spyOn(window.history, "pushState");
    const { result } = montar();

    act(() => result.current.escolher(2));
    await waitFor(() => expect(result.current.tela).toBe("pix"));
    act(() => result.current.escolher(5));
    await waitFor(() => expect(escolherGorjeta).toHaveBeenCalledTimes(2));
    expect(push).toHaveBeenCalledTimes(1);
  });
});
