import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

import { useAbrirRecibo } from "./useAbrirRecibo";

describe("useAbrirRecibo", () => {
  beforeEach(() => replace.mockReset());

  it("sem código de recibo não navega", async () => {
    renderHook(() => useAbrirRecibo(null));
    await Promise.resolve();
    expect(replace).not.toHaveBeenCalled();
  });

  it("substitui a página pela rota do recibo", async () => {
    renderHook(() => useAbrirRecibo("ABCD1234"));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/recibo/ABCD1234"));
    expect(replace).toHaveBeenCalledTimes(1);
  });

  it("espera o histórico da tela do Pix ser liberado antes de navegar", async () => {
    let liberar: () => void = () => {};
    const liberarHistorico = vi.fn(() => new Promise<void>((resolver) => (liberar = resolver)));
    renderHook(() => useAbrirRecibo("ABCD1234", liberarHistorico));

    await Promise.resolve();
    expect(liberarHistorico).toHaveBeenCalledTimes(1);
    expect(replace).not.toHaveBeenCalled();

    liberar();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/recibo/ABCD1234"));
  });

  it("navega uma única vez mesmo com novos renders", async () => {
    const { rerender } = renderHook(() => useAbrirRecibo("ABCD1234", () => Promise.resolve()));
    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    rerender();
    rerender();
    await Promise.resolve();
    expect(replace).toHaveBeenCalledTimes(1);
  });

  it("não navega se a tela sair antes de o histórico ser liberado", async () => {
    let liberar: () => void = () => {};
    const liberarHistorico = () => new Promise<void>((resolver) => (liberar = resolver));
    const { unmount } = renderHook(() => useAbrirRecibo("ABCD1234", liberarHistorico));
    unmount();
    liberar();
    await Promise.resolve();
    await Promise.resolve();
    expect(replace).not.toHaveBeenCalled();
  });
});
