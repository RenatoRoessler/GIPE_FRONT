import { describe, expect, it } from "vitest";
import { ApiError } from "../errors";
import { fromPagamentoDigital, fromPagamentoPixPedido } from "./pagamentoPix.mapper";

describe("fromPagamentoDigital", () => {
  it("lê o bloco completo de um Pix pago", () => {
    expect(
      fromPagamentoDigital({
        disponivel: true,
        status: 2,
        valor: 5,
        cobreAte: "2026-11-24T13:26:00",
        pagoEm: "2026-11-24T12:19:00",
        idPix: "E2E123",
      }),
    ).toEqual({
      disponivel: true,
      status: 2,
      valor: 5,
      cobreAte: "2026-11-24T13:26:00",
      pagoEm: "2026-11-24T12:19:00",
      idPix: "E2E123",
    });
  });

  it("sem pedido, só diz que está disponível e deixa o resto como não informado", () => {
    const digital = fromPagamentoDigital({ disponivel: true });
    expect(digital).toEqual({ disponivel: true });
    expect(digital && "cobreAte" in digital).toBe(false);
  });

  it("distingue cobreAte nulo (o valor não sobe mais) de cobreAte ausente", () => {
    expect(fromPagamentoDigital({ disponivel: true, cobreAte: null })).toEqual({ disponivel: true, cobreAte: null });
  });

  it("trata disponível diferente de true e status desconhecido com segurança", () => {
    expect(fromPagamentoDigital({ disponivel: "sim", status: 9 })).toEqual({ disponivel: false, status: null });
  });

  it("sem objeto, não há pagamento digital", () => {
    expect(fromPagamentoDigital(undefined)).toBeUndefined();
    expect(fromPagamentoDigital(null)).toBeUndefined();
    expect(fromPagamentoDigital("x")).toBeUndefined();
    expect(fromPagamentoDigital([])).toBeUndefined();
  });
});

describe("fromPagamentoPixPedido", () => {
  // Resposta real do back (POST /Patio/comprovante/cliente/pagamento).
  const resposta = {
    disponivel: true,
    pagamentoDigitalId: 7,
    valor: 5.0,
    status: 1,
    statusDescricao: "Pendente",
    pixCopiaCola: "00020126580014br.gov.bcb.pix0136b76aa9c2-2ec4-4110-954e-ebfe34f05b6152040000530398654045.005802BR",
    pixExpiracao: "2026-11-26T20:21:24.2074324",
    cobreAte: "2026-11-26T21:08:00",
  };

  it("converte a resposta real do pedido", () => {
    expect(fromPagamentoPixPedido(resposta)).toEqual({
      status: 1,
      valor: 5,
      cobreAte: "2026-11-26T21:08:00",
      copiaECola: resposta.pixCopiaCola,
      expiraEm: "2026-11-26T20:21:24.2074324",
      idPix: null,
    });
  });

  it("o id interno do pagamento não vira o id do Pix", () => {
    expect(fromPagamentoPixPedido(resposta).idPix).toBeNull();
    expect(fromPagamentoPixPedido({ ...resposta, idPix: "E2E123" }).idPix).toBe("E2E123");
  });

  it("aceita cobreAte nulo (o valor não sobe mais)", () => {
    expect(fromPagamentoPixPedido({ ...resposta, cobreAte: null })).toMatchObject({ cobreAte: null });
  });

  it("assume Pendente quando o status não vem", () => {
    expect(fromPagamentoPixPedido({ ...resposta, status: undefined }).status).toBe(1);
  });

  it.each([
    ["sem código", { ...resposta, pixCopiaCola: "" }],
    ["sem o campo do código", { ...resposta, pixCopiaCola: undefined }],
    ["sem validade", { ...resposta, pixExpiracao: null }],
    ["sem valor", { ...resposta, valor: "abc" }],
    ["sem corpo", null],
  ])("rejeita a resposta %s", (_nome, bruto) => {
    expect(() => fromPagamentoPixPedido(bruto)).toThrow(ApiError);
  });
});
