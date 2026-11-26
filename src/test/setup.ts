import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(() => {
  cleanup();
});

// jsdom não implementa window.scrollTo (usado ao trocar de tela no comprovante); o vazio evita o ruído no console.
if (typeof window !== "undefined") {
  window.scrollTo = () => {};
}

// jsdom não implementa scrollIntoView; os testes que precisam verificar a rolagem trocam este vazio por um espião.
if (typeof Element !== "undefined" && typeof Element.prototype.scrollIntoView !== "function") {
  Element.prototype.scrollIntoView = () => {};
}
