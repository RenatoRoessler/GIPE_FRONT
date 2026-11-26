import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithTheme } from "@/test/render";
import { QrCode } from "./QrCode";

describe("QrCode", () => {
  it("mostra o QR com o texto alternativo", () => {
    renderWithTheme(<QrCode value="AB12CD34" label="QR code de saída" />);
    expect(screen.getByRole("img", { name: "QR code de saída" })).toBeInTheDocument();
  });

  it("marca o destaque só quando pedido", () => {
    const { container, rerender } = renderWithTheme(<QrCode value="AB12CD34" label="QR" />);
    expect(container.querySelector("[data-destaque]")).toBeNull();
    rerender(<QrCode value="AB12CD34" label="QR" destaque />);
    expect(container.querySelector("[data-destaque='true']")).not.toBeNull();
  });

  it("aceita outro nível de correção sem mudar o QR para quem não pede", () => {
    const { container: padrao } = renderWithTheme(<QrCode value={"0002".repeat(60)} label="QR" />);
    const { container: leve } = renderWithTheme(<QrCode value={"0002".repeat(60)} label="QR" level="L" />);
    const modulos = (raiz: HTMLElement) => Array.from(raiz.querySelectorAll("svg path")).at(-1)?.getAttribute("d");
    expect(modulos(padrao)).toBeTruthy();
    expect(modulos(padrao)).not.toBe(modulos(leve));
  });
});
