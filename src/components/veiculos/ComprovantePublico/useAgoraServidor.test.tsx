import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAgoraServidor } from "./useAgoraServidor";

const BASE = new Date("2026-11-24T12:19:00").getTime();

describe("useAgoraServidor", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(BASE);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("começa na hora do aparelho corrigida pela diferença do servidor", () => {
    const { result } = renderHook(() => useAgoraServidor(30_000, 1_000));
    expect(result.current).toBe(BASE + 30_000);
  });

  it("avança no intervalo pedido", () => {
    const { result } = renderHook(() => useAgoraServidor(0, 1_000));
    act(() => {
      vi.advanceTimersByTime(3_000);
    });
    expect(result.current).toBe(BASE + 3_000);
  });

  it("atualiza quando a diferença muda", () => {
    const { result, rerender } = renderHook(({ dif }) => useAgoraServidor(dif, 30_000), { initialProps: { dif: 0 } });
    rerender({ dif: -60_000 });
    act(() => {
      vi.advanceTimersByTime(0);
    });
    expect(result.current).toBe(BASE - 60_000);
  });

  it("ao voltar de uma aba em segundo plano, já mostra a hora certa", () => {
    const { result } = renderHook(() => useAgoraServidor(0, 60_000));
    // Aba escondida: o relógio andou, mas o intervalo não rodou.
    vi.setSystemTime(BASE + 45_000);
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(result.current).toBe(BASE + 45_000);
  });

  it("limpa o intervalo ao desmontar", () => {
    const { unmount } = renderHook(() => useAgoraServidor(0, 1_000));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
