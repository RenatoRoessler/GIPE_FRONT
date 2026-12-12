import { describe, expect, it } from "vitest";
import { ApiError } from "../errors";
import { fromGorjetaEscolhida, fromGorjetaRecibo } from "./gorjeta.mapper";

const completo = { operador: "Marcos", sugestoes: [1, 2, 5], valorMinimo: 1, valorMaximo: 100, disponivel: true, gorjetaId: 10, valor: 5, status: 1 };

describe("fromGorjetaRecibo", () => {
  it("lê o bloco completo", () => {
    expect(fromGorjetaRecibo(completo)).toEqual(completo);
  });

  it("devolve nulo sem bloco ou sem o nome do operador", () => {
    expect(fromGorjetaRecibo(null)).toBeNull();
    expect(fromGorjetaRecibo(undefined)).toBeNull();
    expect(fromGorjetaRecibo([])).toBeNull();
    expect(fromGorjetaRecibo({ ...completo, operador: "  " })).toBeNull();
  });

  it("usa as sugestões e a faixa padrão quando vêm vazias ou inválidas", () => {
    expect(fromGorjetaRecibo({ operador: "Ana", sugestoes: [], valorMinimo: 10, valorMaximo: 5 })).toMatchObject({
      sugestoes: [1, 2, 5],
      valorMinimo: 1,
      valorMaximo: 100,
    });
  });

  it("só aceita disponível literal e status 1 ou 2", () => {
    expect(fromGorjetaRecibo({ ...completo, disponivel: "true", status: 3 })).toMatchObject({ disponivel: false, status: null });
    expect(fromGorjetaRecibo({ ...completo, status: 2 })).toMatchObject({ status: 2 });
  });

  it("aceita números em texto e descarta sugestões inválidas", () => {
    expect(fromGorjetaRecibo({ ...completo, sugestoes: ["3", 0, -1, "x", 7] })).toMatchObject({ sugestoes: [3, 7] });
  });
});

describe("fromGorjetaEscolhida", () => {
  it("devolve o pedido de Pix no formato do ticket", () => {
    expect(fromGorjetaEscolhida({ gorjetaId: 7, status: 1, valor: 2, pixCopiaCola: "000201", pixExpiracao: "2026-12-12T10:30:00" }, 2)).toEqual({
      gorjetaId: 7,
      pedido: { status: 1, valor: 2, cobreAte: null, copiaECola: "000201", expiraEm: "2026-12-12T10:30:00", idPix: null },
    });
  });

  it("usa o valor pedido quando a resposta não o traz", () => {
    expect(fromGorjetaEscolhida({ pixCopiaCola: "000201", pixExpiracao: "2026-12-12T10:30:00" }, 5).pedido?.valor).toBe(5);
  });

  it("devolve pedido nulo quando não há conta de recebimento (sem Pix)", () => {
    expect(fromGorjetaEscolhida({ gorjetaId: 7, status: 1, pixCopiaCola: null, pixExpiracao: null }, 2)).toEqual({ gorjetaId: 7, pedido: null });
  });

  it("trata código sem validade, ou o contrário, e resposta vazia como falha do servidor", () => {
    expect(() => fromGorjetaEscolhida({ pixCopiaCola: "000201" }, 2)).toThrow(ApiError);
    expect(() => fromGorjetaEscolhida({ pixExpiracao: "2026-12-12T10:30:00" }, 2)).toThrow(ApiError);
    expect(() => fromGorjetaEscolhida(null, 2)).toThrow(ApiError);
  });
});
