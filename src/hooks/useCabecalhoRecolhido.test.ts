import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCabecalhoRecolhido } from "./useCabecalhoRecolhido";

// Rola a janela até `y` e deixa passar o quadro de animação em que o hook mede.
function rolarPara(y: number) {
  act(() => {
    Object.defineProperty(window, "scrollY", { value: y, configurable: true });
    window.dispatchEvent(new Event("scroll"));
    vi.runAllTimers();
  });
}

describe("useCabecalhoRecolhido", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => setTimeout(() => callback(0), 0) as unknown as number);
    vi.stubGlobal("cancelAnimationFrame", (id: number) => clearTimeout(id));
    Object.defineProperty(window, "scrollY", { value: 0, configurable: true });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("começa à vista e fica à vista perto do topo, mesmo rolando um pouco", () => {
    const { result } = renderHook(() => useCabecalhoRecolhido(true));

    expect(result.current).toBe(false);
    rolarPara(40);
    expect(result.current).toBe(false);
  });

  it("recolhe ao rolar para baixo e volta ao rolar para cima", () => {
    const { result } = renderHook(() => useCabecalhoRecolhido(true));

    rolarPara(300);
    expect(result.current).toBe(true);
    rolarPara(280);
    expect(result.current).toBe(false);
  });

  it("um movimento pequeno não faz o cabeçalho tremer", () => {
    const { result } = renderHook(() => useCabecalhoRecolhido(true));

    rolarPara(300);
    expect(result.current).toBe(true);
    rolarPara(296);
    expect(result.current).toBe(true);
  });

  it("volta a aparecer quando a rolagem chega ao topo", () => {
    const { result } = renderHook(() => useCabecalhoRecolhido(true));

    rolarPara(400);
    expect(result.current).toBe(true);
    rolarPara(20);
    expect(result.current).toBe(false);
  });

  it("desativado (tela grande) nunca recolhe", () => {
    const { result } = renderHook(() => useCabecalhoRecolhido(false));

    rolarPara(500);
    expect(result.current).toBe(false);
  });
});
