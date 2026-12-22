import { describe, expect, it } from "vitest";
import type { ConfiguracaoNota } from "@/types/notaFiscal";
import { configuracaoFiscalSchema, parseAliquota, toPayload, valoresIniciais, type ConfiguracaoFiscalValues } from "./configuracaoFiscal";

const config: ConfiguracaoNota = {
  configurada: true,
  cnpj: "33233645000123",
  razaoSocial: "Empresa",
  padraoNfse: 1,
  modoEmissao: 2,
  ambiente: 1,
  regimeTributario: 3,
  codigoMunicipioIbge: "4204202",
  inscricaoMunicipal: null,
  codigoTributacaoNacional: "110101",
  codigoTributacaoMunicipal: null,
  codigoNbs: null,
  aliquotaIss: 2.5,
  issRetido: false,
  discriminacaoPadrao: "Estacionamento",
  serie: "1",
  emissaoAutomatica: false,
  possuiCertificado: false,
  certificadoValidade: null,
  camposSugeridos: [],
};

function erros(valores: ConfiguracaoFiscalValues, automatico = false) {
  const resultado = configuracaoFiscalSchema(automatico).safeParse(valores);
  return resultado.success ? {} : Object.fromEntries([...resultado.error.issues].reverse().map((issue) => [issue.path[0], issue.message]));
}

describe("parseAliquota", () => {
  it("aceita vírgula ou ponto, de 0 a 100, até 2 casas", () => {
    expect(parseAliquota("2,5")).toBe(2.5);
    expect(parseAliquota("5.00")).toBe(5);
    expect(parseAliquota("100")).toBe(100);
    expect(parseAliquota("100,01")).toBeNull();
    expect(parseAliquota("2,555")).toBeNull();
    expect(parseAliquota("abc")).toBeNull();
    expect(parseAliquota("")).toBeNull();
  });
});

describe("valoresIniciais", () => {
  it("monta o formulário a partir da configuração", () => {
    expect(valoresIniciais(config)).toMatchObject({ padrao: "1", ambiente: "1", regime: "3", municipio: "4204202", aliquota: "2,5", discriminacao: "Estacionamento", nbs: "" });
  });

  it("sem dados, cai em Emissor Nacional e Produção", () => {
    const vazia = { ...config, padraoNfse: null, ambiente: null, regimeTributario: null };
    expect(valoresIniciais(vazia)).toMatchObject({ padrao: "1", ambiente: "1", regime: "" });
  });
});

describe("configuracaoFiscalSchema", () => {
  const ok = valoresIniciais(config);

  it("aceita a configuração válida", () => {
    expect(erros(ok)).toEqual({});
  });

  it("recusa códigos fora do formato", () => {
    expect(erros({ ...ok, municipio: "123" }).municipio).toBe("Informe o código IBGE com 7 dígitos.");
    expect(erros({ ...ok, tributacaoNacional: "1101" }).tributacaoNacional).toBe("O código tem 6 dígitos.");
    expect(erros({ ...ok, tributacaoMunicipal: "1234" }).tributacaoMunicipal).toBe("Use até 3 dígitos.");
    expect(erros({ ...ok, nbs: "12" }).nbs).toBe("O código NBS tem 9 dígitos.");
    expect(erros({ ...ok, aliquota: "101" }).aliquota).toBe("Informe de 0 a 100, com até 2 casas.");
  });

  it("limita inscrição e discriminação", () => {
    expect(erros({ ...ok, inscricao: "1".repeat(21) }).inscricao).toBe("Use no máximo 20 caracteres.");
    expect(erros({ ...ok, discriminacao: "a".repeat(1001) }).discriminacao).toBe("Use no máximo 1000 caracteres.");
  });

  it("campos vazios são aceitos no Assistido e exigidos no Automático", () => {
    const vazio = { ...ok, regime: "", municipio: "" };
    expect(erros(vazio)).toEqual({});
    expect(erros(vazio, true)).toEqual({ regime: "Informe o regime tributário.", municipio: "Informe o código IBGE do município." });
  });
});

describe("toPayload", () => {
  it("manda tudo, convertendo a alíquota e mantendo o que a tela não edita", () => {
    expect(toPayload(valoresIniciais(config), config)).toEqual({
      padraoNfse: 1,
      modoEmissao: 2,
      ambiente: 1,
      regimeTributario: 3,
      codigoMunicipioIbge: "4204202",
      codigoTributacaoNacional: "110101",
      aliquotaIss: 2.5,
      issRetido: false,
      discriminacaoPadrao: "Estacionamento",
      serie: "1",
      emissaoAutomatica: false,
    });
  });

  it("omite campos vazios", () => {
    const payload = toPayload({ ...valoresIniciais(config), regime: "", municipio: "", aliquota: "", discriminacao: "" }, config);
    expect(payload).not.toHaveProperty("regimeTributario");
    expect(payload).not.toHaveProperty("codigoMunicipioIbge");
    expect(payload).not.toHaveProperty("aliquotaIss");
    expect(payload).not.toHaveProperty("discriminacaoPadrao");
  });

  it("padrão Municipal força o modo Assistido; Nacional preserva o modo gravado", () => {
    const automatica = { ...config, modoEmissao: 1, emissaoAutomatica: true };
    expect(toPayload({ ...valoresIniciais(automatica), padrao: "2" }, automatica)).toMatchObject({ padraoNfse: 2, modoEmissao: 2 });
    expect(toPayload(valoresIniciais(automatica), automatica)).toMatchObject({ padraoNfse: 1, modoEmissao: 1, emissaoAutomatica: true });
  });
});
