import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../client", () => ({ api: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }));

import { api } from "../client";
import { ApiError } from "../errors";
import { descartarNota, desfazerLancamento, editarLancamento, fromNotaResponse, getNota, lancarNota, listNotasLancadas, restaurarNota, toLancamentoFormData, listNotasPendentes, getConfiguracaoNota, salvarConfiguracaoNota, solicitarNotaFiscal, toSolicitarPayload } from "./notaFiscal";

const VAZIA = {
  notaFiscalId: null,
  valor: null,
  dataSolicitacao: null,
  dataLancamento: null,
  documento: null,
  nome: null,
  email: null,
  placa: null,
  servico: null,
  descricaoFormaPagamento: null,
  numeroNfse: null,
  chaveAcesso: null,
  codigoVerificacao: null,
  dataEmissaoNfse: null,
  possuiPdf: false,
  nfseEmissaoGuid: null,
};

describe("fromNotaResponse", () => {
  it("lê os campos conhecidos", () => {
    expect(
      fromNotaResponse({
        notaFiscalId: 7,
        valor: 151,
        dataSolicitacao: "2026-10-22T12:00:00",
        dataLancamento: "2026-10-23T09:00:00",
        documento: "52998224725",
        nome: "Maria",
        email: "maria@exemplo.com",
        placa: "HZB5188",
        servico: "Estacionamento",
        descricaoFormaPagamento: "Pix",
        numeroNfse: "1042",
        codigoVerificacao: "A7K2",
        possuiPdf: true,
      }),
    ).toEqual({
      ...VAZIA,
      notaFiscalId: 7,
      valor: 151,
      dataSolicitacao: "2026-10-22T12:00:00",
      dataLancamento: "2026-10-23T09:00:00",
      documento: "52998224725",
      nome: "Maria",
      email: "maria@exemplo.com",
      placa: "HZB5188",
      servico: "Estacionamento",
      descricaoFormaPagamento: "Pix",
      numeroNfse: "1042",
      codigoVerificacao: "A7K2",
      possuiPdf: true,
    });
  });

  it("campos ausentes, vazios ou de tipo errado viram nulo, nunca o texto \"null\"", () => {
    expect(fromNotaResponse({ notaFiscalId: "7", valor: "10", email: "  ", documento: null })).toEqual(VAZIA);
  });
});

describe("detalhe e ações do pedido", () => {
  beforeEach(() => vi.clearAllMocks());

  const lancamento = {
    numero: " 1042 ",
    dataEmissao: "2026-12-18",
    nome: "",
    documento: "529.982.247-25",
    codigoVerificacao: "",
    chaveAcesso: "",
    pdf: null,
  };

  it("getNota lê o pedido e o histórico", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: { pedido: { notaFiscalId: 3, valor: 65 }, historico: [{ tipo: 1, descricao: "Nota solicitada", responsavel: "Cliente", data: "2026-12-18T18:39:13" }, null] },
    });
    const detalhe = await getNota(3);

    expect(api.get).toHaveBeenCalledWith("/nota-fiscal/3");
    expect(detalhe.pedido.valor).toBe(65);
    expect(detalhe.historico).toEqual([{ tipo: 1, descricao: "Nota solicitada", numeroNfse: null, motivo: null, responsavel: "Cliente", data: "2026-12-18T18:39:13" }]);
  });

  it("toLancamentoFormData omite campos vazios, tira a máscara do documento e fixa a hora", () => {
    const form = toLancamentoFormData(lancamento);
    expect([...form.keys()].sort()).toEqual(["DataEmissao", "Documento", "NumeroNfse"]);
    expect(form.get("NumeroNfse")).toBe("1042");
    expect(form.get("Documento")).toBe("52998224725");
    expect(form.get("DataEmissao")).toBe("2026-12-18T12:00:00");
  });

  it("toLancamentoFormData anexa o PDF", () => {
    const pdf = new File(["x"], "nota.pdf", { type: "application/pdf" });
    expect(toLancamentoFormData({ ...lancamento, pdf }).get("Pdf")).toBeInstanceOf(File);
  });

  it("lançar e editar usam POST e PUT em /lancamento com multipart", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: {} });
    vi.mocked(api.put).mockResolvedValue({ data: {} });
    await lancarNota(3, lancamento);
    await editarLancamento(3, lancamento);

    expect(api.post).toHaveBeenCalledWith("/nota-fiscal/3/lancamento", expect.any(FormData));
    expect(api.put).toHaveBeenCalledWith("/nota-fiscal/3/lancamento", expect.any(FormData));
  });

  it("desfazer manda o motivo; descartar e restaurar não têm corpo", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: {} });
    await desfazerLancamento(3, "  Número errado ");
    await descartarNota(3);
    await restaurarNota(3);

    expect(api.post).toHaveBeenNthCalledWith(1, "/nota-fiscal/3/desfazer-lancamento", { motivo: "Número errado" });
    expect(api.post).toHaveBeenNthCalledWith(2, "/nota-fiscal/3/descartar");
    expect(api.post).toHaveBeenNthCalledWith(3, "/nota-fiscal/3/restaurar");
  });
});

describe("listas de notas", () => {
  beforeEach(() => vi.clearAllMocks());

  it("pendentes: GET /nota-fiscal/pendentes, aceitando a lista direta", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [{ notaFiscalId: 1, valor: 10 }, { notaFiscalId: 2, valor: 20 }] });
    const notas = await listNotasPendentes();

    expect(api.get).toHaveBeenCalledWith("/nota-fiscal/pendentes");
    expect(notas.map((nota) => nota.notaFiscalId)).toEqual([1, 2]);
  });

  it("aceita a lista dentro de um envelope e ignora itens que não são objetos", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { itens: [{ notaFiscalId: 3 }, null, "x"] } });
    const notas = await listNotasPendentes();
    expect(notas).toHaveLength(1);
    expect(notas[0].notaFiscalId).toBe(3);
  });

  it("resposta vazia ou estranha vira lista vazia", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: null });
    await expect(listNotasPendentes()).resolves.toEqual([]);
    vi.mocked(api.get).mockResolvedValue({ data: { outra: "coisa" } });
    await expect(listNotasPendentes()).resolves.toEqual([]);
  });

  it("lançadas: GET /nota-fiscal/lancadas com as datas no formato do contrato", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [] });
    await listNotasLancadas({ de: "2026-10-01", ate: "2026-10-23" });

    expect(api.get).toHaveBeenCalledWith("/nota-fiscal/lancadas", {
      params: { dataInicio: "2026/10/01", dataFim: "2026/10/23" },
    });
  });

  it("propaga os erros, como 403 e falha de rede", async () => {
    vi.mocked(api.get).mockRejectedValue(new ApiError("forbidden", undefined, 403));
    await expect(listNotasPendentes()).rejects.toMatchObject({ kind: "forbidden" });

    vi.mocked(api.get).mockRejectedValue(new ApiError("network"));
    await expect(listNotasLancadas({ de: "2026-10-01", ate: "2026-10-23" })).rejects.toMatchObject({ kind: "network" });
  });
});

describe("toSolicitarPayload", () => {
  it("envia o documento só com os caracteres dele, sem máscara", () => {
    expect(toSolicitarPayload({ token: "ABCD1234EF", documento: "529.982.247-25", email: " maria@exemplo.com ", valor: 15100 })).toEqual({
      token: "ABCD1234EF",
      documento: "52998224725",
      email: "maria@exemplo.com",
      valor: 15100,
    });
  });

  it("o nome (ou razão social) vai junto com o documento", () => {
    const payload = toSolicitarPayload({ token: "T", documento: "529.982.247-25", nome: "  Maria Souza ", email: "a@b.co", valor: 10 });
    expect(payload.nome).toBe("Maria Souza");
  });

  it("sem documento, o nome não vai no corpo", () => {
    expect(toSolicitarPayload({ token: "T", documento: "", nome: "Maria", email: "a@b.co", valor: 10 })).not.toHaveProperty("nome");
  });

  it("sem documento, o campo nem vai no corpo", () => {
    const payload = toSolicitarPayload({ token: "ABCD1234EF", documento: "", email: "maria@exemplo.com", valor: 10 });
    expect(payload).not.toHaveProperty("documento");
  });

  it("limita o valor a 2 casas", () => {
    expect(toSolicitarPayload({ token: "T", documento: "", email: "a@b.co", valor: 12.345 }).valor).toBe(12.35);
    expect(toSolicitarPayload({ token: "T", documento: "", email: "a@b.co", valor: 0.1 + 0.2 }).valor).toBe(0.3);
  });
});

describe("solicitarNotaFiscal", () => {
  beforeEach(() => vi.clearAllMocks());

  it("POST /nota-fiscal/cliente/solicitar e devolve a resposta do contrato", async () => {
    const resposta = { notaFiscalId: 9, valor: 15100, dataSolicitacao: "2026-10-23T10:00:00" };
    vi.mocked(api.post).mockResolvedValue({ data: resposta });

    await expect(solicitarNotaFiscal({ token: "ABCD1234EF", documento: "", email: "maria@exemplo.com", valor: 15100 })).resolves.toEqual(resposta);
    expect(api.post).toHaveBeenCalledWith("/nota-fiscal/cliente/solicitar", {
      token: "ABCD1234EF",
      email: "maria@exemplo.com",
      valor: 15100,
    });
  });

  it("propaga os erros do back (limite de tentativas, validação)", async () => {
    vi.mocked(api.post).mockRejectedValue(new ApiError("rate_limited", undefined, 429));
    await expect(solicitarNotaFiscal({ token: "T", documento: "", email: "a@b.co", valor: 1 })).rejects.toMatchObject({ kind: "rate_limited" });

    vi.mocked(api.post).mockRejectedValue(new ApiError("validation", "O valor deve ser igual ao do recibo.", 400));
    await expect(solicitarNotaFiscal({ token: "T", documento: "", email: "a@b.co", valor: 1 })).rejects.toMatchObject({
      kind: "validation",
      message: "O valor deve ser igual ao do recibo.",
    });
  });
});

describe("salvarConfiguracaoNota", () => {
  it("PUT /nota-fiscal/configuracao com padrão, modo e ambiente", async () => {
    vi.mocked(api.put).mockResolvedValue({ data: undefined });
    await salvarConfiguracaoNota({ padraoNfse: 1, modoEmissao: 2, ambiente: 1 });
    expect(api.put).toHaveBeenCalledWith("/nota-fiscal/configuracao", { padraoNfse: 1, modoEmissao: 2, ambiente: 1 });
  });
});

describe("getConfiguracaoNota", () => {
  it("lê a configuração completa", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: {
        configurada: true,
        cnpj: "33233645000123",
        razaoSocial: "Empresa de Teste",
        padraoNfse: 1,
        modoEmissao: 2,
        ambiente: 1,
        regimeTributario: 3,
        codigoMunicipioIbge: 4204202,
        inscricaoMunicipal: "123",
        codigoTributacaoNacional: "110101",
        codigoTributacaoMunicipal: null,
        codigoNbs: "123456789",
        aliquotaIss: 2.5,
        issRetido: true,
        discriminacaoPadrao: "Serviço de estacionamento",
        serie: "1",
        emissaoAutomatica: false,
        possuiCertificado: true,
        certificadoValidade: "2027-01-01T00:00:00",
        camposSugeridos: ["regimeTributario", 7],
      },
    });
    const config = await getConfiguracaoNota();

    expect(api.get).toHaveBeenCalledWith("/nota-fiscal/configuracao");
    expect(config).toMatchObject({
      configurada: true,
      razaoSocial: "Empresa de Teste",
      padraoNfse: 1,
      modoEmissao: 2,
      ambiente: 1,
      regimeTributario: 3,
      codigoMunicipioIbge: "4204202",
      codigoNbs: "123456789",
      aliquotaIss: 2.5,
      issRetido: true,
      possuiCertificado: true,
      camposSugeridos: ["regimeTributario"],
    });
  });

  it("deixa nulo o que a API não descobriu", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { configurada: false, padraoNfse: null, regimeTributario: null, codigoMunicipioIbge: "3550308" } });
    const config = await getConfiguracaoNota();
    expect(config).toMatchObject({ configurada: false, padraoNfse: null, regimeTributario: null, codigoMunicipioIbge: "3550308", aliquotaIss: null, issRetido: false, camposSugeridos: [] });
  });
});
