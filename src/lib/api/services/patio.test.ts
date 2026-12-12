import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ComprovanteCliente, ComprovantePorPlaca, ReciboCliente } from "@/types/veiculo";

vi.mock("../client", () => ({ api: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }));

import { api } from "../client";
import { ApiError } from "../errors";
import {
  atualizarPrisma,
  consultarComprovante,
  consultarComprovantePorPlaca,
  consultarRecibo,
  consultarSituacaoComprovante,
  resolverBuscaPorToken,
  solicitarPagamentoPix,
} from "./patio";

const comprovante = { token: "227SUSYV", placa: "LWJ2686" } as ComprovanteCliente;

describe("consultarComprovante", () => {
  beforeEach(() => vi.clearAllMocks());

  it("consulta o comprovante pelo token", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: comprovante });
    await expect(consultarComprovante("227SUSYV")).resolves.toEqual(comprovante);
    expect(api.get).toHaveBeenCalledWith("/Patio/comprovante/cliente", { params: { token: "227SUSYV" } });
  });

  it("converte os serviços do comprovante e deixa de fora o cancelado", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: {
        ...comprovante,
        servicos: [
          { nome: "Lavagem", valor: 30, status: 2 },
          { nome: "Cera", valor: 80, status: 4 },
        ],
      },
    });
    await expect(consultarComprovante("227SUSYV")).resolves.toMatchObject({
      servicos: [{ nome: "Lavagem", valorCentavos: 3000, status: 2, previsaoEm: null, prontoEm: null }],
    });
  });

  it("sem serviços na resposta, devolve o comprovante sem o campo", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: comprovante });
    expect(await consultarComprovante("227SUSYV")).not.toHaveProperty("servicos");
  });

  it.each([
    ["not_found", 404],
    ["validation", 400],
  ] as const)("converte %s em comprovante não encontrado", async (kind, status) => {
    vi.mocked(api.get).mockRejectedValue(new ApiError(kind, undefined, status));
    await expect(consultarComprovante("XXXX")).rejects.toMatchObject({ kind: "not_found", status: 404 });
  });

  it("propaga os demais erros", async () => {
    vi.mocked(api.get).mockRejectedValue(new ApiError("server", undefined, 500));
    await expect(consultarComprovante("XXXX")).rejects.toMatchObject({ kind: "server" });
  });

  it("converte o bloco de pagamento digital quando a resposta o traz", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { ...comprovante, pagamentoDigital: { disponivel: true, status: 1 } } });
    await expect(consultarComprovante("227SUSYV")).resolves.toMatchObject({ pagamentoDigital: { disponivel: true, status: 1 } });
  });

  it("sem o bloco de pagamento digital, devolve o comprovante sem o campo", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: comprovante });
    expect(await consultarComprovante("227SUSYV")).not.toHaveProperty("pagamentoDigital");
  });
});

describe("solicitarPagamentoPix", () => {
  beforeEach(() => vi.clearAllMocks());

  const resposta = {
    status: 1,
    valor: 5,
    cobreAte: "2026-11-24T13:26:00",
    pixCopiaCola: "00020126580014BR.GOV.BCB.PIX",
    pixExpiracao: "2026-11-24T12:29:00",
  };

  it("pede o Pix só com o token, sem valor", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: resposta });
    await expect(solicitarPagamentoPix("AB12CD34")).resolves.toMatchObject({ valor: 5, copiaECola: resposta.pixCopiaCola, status: 1 });
    expect(api.post).toHaveBeenCalledWith("/Patio/comprovante/cliente/pagamento", { token: "AB12CD34" });
  });

  it("converte 404 em comprovante não encontrado", async () => {
    vi.mocked(api.post).mockRejectedValue(new ApiError("not_found", undefined, 404));
    await expect(solicitarPagamentoPix("XXXX")).rejects.toMatchObject({ kind: "not_found", status: 404 });
  });

  it.each(["rate_limited", "server", "network", "validation"] as const)("propaga o erro %s", async (kind) => {
    vi.mocked(api.post).mockRejectedValue(new ApiError(kind));
    await expect(solicitarPagamentoPix("AB12CD34")).rejects.toMatchObject({ kind });
  });

  it("rejeita resposta sem o código do Pix", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { status: 1, valor: 5 } });
    await expect(solicitarPagamentoPix("AB12CD34")).rejects.toMatchObject({ kind: "server" });
  });
});

const porPlaca = { token: "P8WRVRQW", placa: "QQQ5Z8" } as ComprovantePorPlaca;

describe("consultarComprovantePorPlaca", () => {
  beforeEach(() => vi.clearAllMocks());

  it("consulta o comprovante pela empresa e pela placa, sem login", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: porPlaca });
    await expect(consultarComprovantePorPlaca("guid-da-empresa", "QQQ5Z8")).resolves.toEqual(porPlaca);
    expect(api.get).toHaveBeenCalledWith("/Patio/comprovante/cliente/placa", {
      params: { empresa: "guid-da-empresa", placa: "QQQ5Z8" },
    });
  });

  it("converte os serviços também no comprovante pela placa", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { ...porPlaca, servicos: [{ nome: "Lavagem", valor: 30, status: 3, prontoEm: "2026-11-11T21:40:00" }] } });
    await expect(consultarComprovantePorPlaca("guid", "QQQ5Z8")).resolves.toMatchObject({
      servicos: [{ nome: "Lavagem", valorCentavos: 3000, status: 3, prontoEm: "2026-11-11T21:40:00" }],
    });
  });

  it.each([
    ["not_found", 404],
    ["validation", 400],
  ] as const)("converte %s em ticket não encontrado", async (kind, status) => {
    vi.mocked(api.get).mockRejectedValue(new ApiError(kind, undefined, status));
    await expect(consultarComprovantePorPlaca("guid", "XXX0X00")).rejects.toMatchObject({
      kind: "not_found",
      status: 404,
      message: "Ticket não encontrado.",
    });
  });

  it("propaga os demais erros, como falha de rede e do servidor", async () => {
    vi.mocked(api.get).mockRejectedValue(new ApiError("server", undefined, 500));
    await expect(consultarComprovantePorPlaca("guid", "XXX0X00")).rejects.toMatchObject({ kind: "server" });
    vi.mocked(api.get).mockRejectedValue(new ApiError("network"));
    await expect(consultarComprovantePorPlaca("guid", "XXX0X00")).rejects.toMatchObject({ kind: "network" });
  });
});

const recibo = { token: "ABCD1234EF", placa: "LWJ2686", valor: 15100 } as ReciboCliente;

describe("consultarRecibo", () => {
  beforeEach(() => vi.clearAllMocks());

  it("consulta o recibo pelo código, sem login", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: recibo });
    await expect(consultarRecibo("ABCD1234EF")).resolves.toEqual(recibo);
    expect(api.get).toHaveBeenCalledWith("/Patio/recibo/cliente", { params: { token: "ABCD1234EF" } });
  });

  it("lê o bloco da gorjeta do recibo", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: { ...recibo, gorjeta: { operador: "Marcos", sugestoes: [1, 2, 5], valorMinimo: 1, valorMaximo: 100, disponivel: true, gorjetaId: null, valor: null, status: null } },
    });
    await expect(consultarRecibo("ABCD1234EF")).resolves.toMatchObject({
      gorjeta: { operador: "Marcos", sugestoes: [1, 2, 5], disponivel: true, status: null },
    });
  });

  it("deixa a gorjeta nula quando o bloco vem nulo ou sem os dados mínimos", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { ...recibo, gorjeta: null } });
    await expect(consultarRecibo("ABCD1234EF")).resolves.toMatchObject({ gorjeta: null });
    vi.mocked(api.get).mockResolvedValue({ data: { ...recibo, gorjeta: { disponivel: true } } });
    await expect(consultarRecibo("ABCD1234EF")).resolves.toMatchObject({ gorjeta: null });
  });

  it.each([
    ["not_found", 404],
    ["validation", 400],
  ] as const)("converte %s em recibo não encontrado", async (kind, status) => {
    vi.mocked(api.get).mockRejectedValue(new ApiError(kind, undefined, status));
    await expect(consultarRecibo("XXXX")).rejects.toMatchObject({ kind: "not_found", status: 404, message: "Recibo não encontrado." });
  });

  it("propaga os demais erros, como falha de rede e do servidor", async () => {
    vi.mocked(api.get).mockRejectedValue(new ApiError("server", undefined, 500));
    await expect(consultarRecibo("XXXX")).rejects.toMatchObject({ kind: "server" });

    vi.mocked(api.get).mockRejectedValue(new ApiError("network"));
    await expect(consultarRecibo("XXXX")).rejects.toMatchObject({ kind: "network" });
  });
});

describe("consultarSituacaoComprovante", () => {
  beforeEach(() => vi.clearAllMocks());

  it("consulta a situação pelo token, sem login", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { situacao: 1, tokenRecibo: null, dataHoraSaida: null } });
    await expect(consultarSituacaoComprovante("227SUSYV")).resolves.toEqual({ situacao: 1, tokenRecibo: null, dataHoraSaida: null });
    expect(api.get).toHaveBeenCalledWith("/Patio/comprovante/cliente/situacao", { params: { token: "227SUSYV" } });
  });

  it("devolve o código do recibo e o horário da saída com valor", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { situacao: 2, tokenRecibo: "ABCD1234", dataHoraSaida: "2026-11-29T13:26:00" } });
    await expect(consultarSituacaoComprovante("227SUSYV")).resolves.toEqual({
      situacao: 2,
      tokenRecibo: "ABCD1234",
      dataHoraSaida: "2026-11-29T13:26:00",
    });
  });

  it("mantém o recibo nulo na saída sem valor", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { situacao: 2, tokenRecibo: null, dataHoraSaida: "2026-11-29T13:26:00" } });
    await expect(consultarSituacaoComprovante("227SUSYV")).resolves.toMatchObject({ situacao: 2, tokenRecibo: null });
  });

  it.each([[0], [3], ["x"], [null]])("trata a situação %s como veículo no pátio", async (situacao) => {
    vi.mocked(api.get).mockResolvedValue({ data: { situacao, tokenRecibo: "ABCD1234", dataHoraSaida: null } });
    await expect(consultarSituacaoComprovante("227SUSYV")).resolves.toMatchObject({ situacao: 1 });
  });

  it("aceita corpo vazio como veículo no pátio", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: undefined });
    await expect(consultarSituacaoComprovante("227SUSYV")).resolves.toEqual({ situacao: 1, tokenRecibo: null, dataHoraSaida: null });
  });

  it.each([
    ["not_found", 404],
    ["validation", 400],
  ] as const)("converte %s em comprovante não encontrado", async (kind, status) => {
    vi.mocked(api.get).mockRejectedValue(new ApiError(kind, undefined, status));
    await expect(consultarSituacaoComprovante("XXXX")).rejects.toMatchObject({ kind: "not_found", status: 404 });
  });

  it("propaga o limite de consultas e as demais falhas", async () => {
    vi.mocked(api.get).mockRejectedValue(new ApiError("rate_limited", undefined, 429));
    await expect(consultarSituacaoComprovante("XXXX")).rejects.toMatchObject({ kind: "rate_limited" });

    vi.mocked(api.get).mockRejectedValue(new ApiError("network"));
    await expect(consultarSituacaoComprovante("XXXX")).rejects.toMatchObject({ kind: "network" });
  });
});

describe("resolverBuscaPorToken", () => {
  beforeEach(() => vi.clearAllMocks());

  it("resolve o token em uma busca por placa", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: comprovante });
    await expect(resolverBuscaPorToken("227SUSYV")).resolves.toEqual({ tipo: "placa", valor: "LWJ2686" });
    expect(api.get).toHaveBeenCalledWith("/Patio/comprovante/cliente", { params: { token: "227SUSYV" } });
  });

  it.each([
    ["not_found", 404],
    ["validation", 400],
  ] as const)("converte %s em token sem ticket aberto", async (kind, status) => {
    vi.mocked(api.get).mockRejectedValue(new ApiError(kind, undefined, status));
    await expect(resolverBuscaPorToken("XXXX")).rejects.toMatchObject({
      kind: "not_found",
      status: 404,
      message: "Nenhum ticket aberto com este token.",
    });
  });

  it("propaga os demais erros", async () => {
    vi.mocked(api.get).mockRejectedValue(new ApiError("server", undefined, 500));
    await expect(resolverBuscaPorToken("XXXX")).rejects.toMatchObject({ kind: "server" });
  });
});

describe("atualizarPrisma", () => {
  beforeEach(() => vi.clearAllMocks());

  it("envia o prisma como número ao veículo do pátio", async () => {
    vi.mocked(api.put).mockResolvedValue({});
    await atualizarPrisma(54, 45);
    expect(api.put).toHaveBeenCalledWith("/Patio/54/prisma", { prisma: 45 });
  });

  it("envia 0 para apagar o prisma", async () => {
    vi.mocked(api.put).mockResolvedValue({});
    await atualizarPrisma(54, null);
    expect(api.put).toHaveBeenCalledWith("/Patio/54/prisma", { prisma: 0 });
  });

  it("veículo que saiu vira um erro de não encontrado em português", async () => {
    vi.mocked(api.put).mockRejectedValue(new ApiError("not_found", "x", 404));
    await expect(atualizarPrisma(54, 3)).rejects.toMatchObject({ kind: "not_found", message: "O veículo não está no pátio." });
  });

  it("erro de validação do back sobe com a mensagem dele", async () => {
    vi.mocked(api.put).mockRejectedValue(new ApiError("validation", "Prisma já está em uso.", 400));
    await expect(atualizarPrisma(54, 3)).rejects.toMatchObject({ kind: "validation", message: "Prisma já está em uso." });
  });
});
