import { describe, expect, it } from "vitest";
import { fromContratos, fromPatio, fromSessao, fromSituacaoPix } from "./areaMensalista.mapper";

describe("mapeadores da área do mensalista", () => {
  it("lê contratos agrupados por estacionamento ou em lista plana", () => {
    const agrupado = fromContratos({ estacionamentos: [{ estacionamento: "Centro", contratos: [{ mensalistaId: 1, placas: ["BRA2E19"] }] }] });
    const plano = fromContratos([{ mensalistaId: 2, estacionamento: { razaoSocial: "Norte" } }]);

    expect(agrupado[0]).toMatchObject({ mensalistaId: 1, estacionamento: "Centro", placas: ["BRA2E19"], situacao: "INATIVO" });
    expect(plano[0]).toMatchObject({ mensalistaId: 2, estacionamento: "Norte" });
  });

  it("junta o veículo com o comprovante", () => {
    const patio = fromPatio({
      veiculos: [{ mensalistaId: 1, avulso: true, comprovante: { placa: "BRA2E19", token: "K7Q29XMB", valorAtual: 18, proximaFaixa: { dataHora: "2026-12-02T12:05:00", valor: 24 } } }],
    });

    expect(patio.veiculos[0]).toMatchObject({ placa: "BRA2E19", token: "K7Q29XMB", valorAtual: 18, proximaFaixa: { valor: 24 } });
    expect(patio.cobrancasParaPagar).toEqual([]);
  });

  it("não autentica sem accessToken ou com authenticated false", () => {
    expect(fromSessao({ authenticated: false, accessToken: "x" }).autenticado).toBe(false);
    expect(fromSessao({}).autenticado).toBe(false);
    expect(fromSessao({ accessToken: "x" }).autenticado).toBe(true);
  });

  it("tolera resposta vazia no PIX", () => {
    expect(fromSituacaoPix(null)).toMatchObject({ status: 1, pago: false, expirado: false });
  });
});
