import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithTheme } from "@/test/render";
import { Toast } from "./Toast";

describe("Toast", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("some sozinho depois do tempo", () => {
    const onDismiss = vi.fn();
    renderWithTheme(<Toast message="Salvo" onDismiss={onDismiss} duration={1000} />);
    expect(screen.getByRole("status")).toHaveTextContent("Salvo");
    act(() => vi.advanceTimersByTime(1000));
    expect(onDismiss).toHaveBeenCalled();
  });

  it("sem ação, não há botão", () => {
    renderWithTheme(<Toast message="Salvo" onDismiss={() => {}} />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("com ação, mostra o botão e chama a ação", () => {
    const onAction = vi.fn();
    renderWithTheme(<Toast message="Pedido descartado" onDismiss={() => {}} actionLabel="Desfazer" onAction={onAction} />);
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
