import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiMensalista } from "../clientMensalista";
import * as area from "./areaMensalista";

vi.mock("../clientMensalista", () => ({ apiMensalista: { get: vi.fn(), post: vi.fn() } }));

const responder = (data: unknown) => vi.mocked(apiMensalista.get).mockResolvedValue({ data });
const chamada = (caminho: string, params?: object) =>
  expect(apiMensalista.get).toHaveBeenLastCalledWith(`/mensalista-area${caminho}`, { params });

describe("serviços de dados do mensalista", () => {
  beforeEach(() => vi.resetAllMocks());

  it("pátio geral e do contrato", async () => {
    responder({ veiculos: [{ mensalistaId: 1, comprovante: { placa: "BRA2E19", sequencial: 152, prisma: 7 } }], cobrancasParaPagar: [{ valor: 220 }] });
    const patio = await area.consultarPatio();
    chamada("/patio");
    expect(patio.veiculos[0]).toMatchObject({ placa: "BRA2E19", sequencial: 152, prisma: 7 });
    expect(patio.cobrancasParaPagar[0].valor).toBe(220);
    await area.consultarPatioDoContrato(3);
    chamada("/contratos/3/patio");
  });

  it("utilização envia o período e lê totais, dias e limite", async () => {
    responder({ totalEntradas: 2, tempoNoPatio: "10h", limitado: true, dias: [{ data: "2026-12-01", passagens: [{ placa: "BRA2E19", avulso: true, valorPago: 18 }] }] });
    const uso = await area.consultarUtilizacao("3m");
    chamada("/utilizacao", { periodo: "3m" });
    expect(uso).toMatchObject({ totalEntradas: 2, tempoNoPatio: "10h", limitado: true });
    expect(uso.dias[0].passagens[0]).toMatchObject({ avulso: true, valorPago: 18 });
  });

  it("contratos, detalhe e texto", async () => {
    responder([{ mensalistaId: 1, situacao: "EM_DIA" }]);
    expect((await area.listarContratos())[0].situacao).toBe("EM_DIA");
    chamada("/contratos");

    responder({
      mensalistaId: 1,
      contratante: { nome: "Carlos" },
      contrato: { dataAceite: "2026-03-12", diaVencimento: 18 },
      tipo: { nome: "Diurno", valor: 220, diasSemana: ["Seg", "Ter"], horarioEntrada: "07:00", horarioSaida: "19:00", quantidadeVagas: 1 },
      veiculos: [{ placa: "BRA2E19", categoria: "Carro médio" }],
      cobrancaPendente: { vencimento: "2026-12-18", valor: 220 },
    });
    expect(await area.consultarContrato(1)).toMatchObject({
      tipoMensal: "Diurno",
      valorMensalidade: 220,
      dias: "Seg, Ter",
      horario: "07:00 às 19:00",
      diaVencimento: 18,
      proximoVencimento: "2026-12-18",
      valorPendente: 220,
      placas: ["BRA2E19"],
    });
    chamada("/contratos/1");

    responder({ titulo: "Contrato", versao: 3, conteudo: "a\nb", hash: "9f" });
    expect(await area.consultarTextoContrato(1)).toMatchObject({ versao: "3", conteudo: "a\nb" });
    chamada("/contratos/1/contrato");
  });

  it("cobranças", async () => {
    responder({ emAberto: [{ valor: 180, situacaoTexto: "Vence hoje" }], historico: [{ dataVencimento: "2026-11-05", statusDescricao: "Paga" }] });
    const cobrancas = await area.consultarCobrancas();
    chamada("/cobrancas");
    expect(cobrancas.emAberto[0].situacaoTexto).toBe("Vence hoje");
    expect(cobrancas.historico[0]).toMatchObject({ vencimento: "2026-11-05", situacaoTexto: "Paga" });
  });

  it("gera e consulta o PIX", async () => {
    vi.mocked(apiMensalista.post).mockResolvedValue({ data: { mensalistaPagamentoDigitalId: 9, valor: 180, pixCopiaCola: "000201" } });
    expect(await area.gerarPix(2)).toMatchObject({ id: "9", valor: 180, copiaCola: "000201" });
    expect(apiMensalista.post).toHaveBeenCalledWith("/mensalista-area/contratos/2/pagamento");
    responder({ status: 2, pago: true });
    expect(await area.consultarPix("9")).toMatchObject({ status: 2, pago: true });
    chamada("/pagamento/9");
  });
});
