import { z } from "zod";
import { AMBIENTE_NFSE, MODO_EMISSAO, PADRAO_NFSE, type ConfiguracaoNota, type ConfiguracaoNotaPayload } from "@/types/notaFiscal";

export const DISCRIMINACAO_MAX = 1000;
export const INSCRICAO_MAX = 20;

// Valores do formulário, todos em texto (campos de entrada); `toPayload` converte para o corpo do PUT.
export type ConfiguracaoFiscalValues = {
  padrao: string;
  ambiente: string;
  regime: string;
  municipio: string;
  tributacaoNacional: string;
  tributacaoMunicipal: string;
  nbs: string;
  inscricao: string;
  aliquota: string;
  issRetido: boolean;
  discriminacao: string;
};

// "2,5" ou "2.5" viram 2.5; vazio ou fora do formato dá nulo.
export function parseAliquota(texto: string): number | null {
  const limpo = texto.trim().replace(",", ".");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(limpo)) return null;
  const valor = Number(limpo);
  return valor >= 0 && valor <= 100 ? valor : null;
}

const opcionalComFormato = (formato: RegExp, mensagem: string) => z.string().trim().refine((valor) => valor === "" || formato.test(valor), mensagem);

// No modo Automático o regime e o município são obrigatórios; no Assistido, opcionais (o Emissor Nacional ou a prefeitura conferem).
export function configuracaoFiscalSchema(automatico: boolean) {
  return z
    .object({
      padrao: z.enum([String(PADRAO_NFSE.Nacional), String(PADRAO_NFSE.Municipal)]),
      ambiente: z.enum([String(AMBIENTE_NFSE.Producao), String(AMBIENTE_NFSE.ProducaoRestrita)]),
      regime: z.string(),
      municipio: opcionalComFormato(/^\d{7}$/, "Informe o código IBGE com 7 dígitos."),
      tributacaoNacional: opcionalComFormato(/^\d{6}$/, "O código tem 6 dígitos."),
      tributacaoMunicipal: opcionalComFormato(/^\d{1,3}$/, "Use até 3 dígitos."),
      nbs: opcionalComFormato(/^\d{9}$/, "O código NBS tem 9 dígitos."),
      inscricao: z.string().trim().max(INSCRICAO_MAX, `Use no máximo ${INSCRICAO_MAX} caracteres.`),
      aliquota: z.string().trim().refine((valor) => valor === "" || parseAliquota(valor) !== null, "Informe de 0 a 100, com até 2 casas."),
      issRetido: z.boolean(),
      discriminacao: z.string().trim().max(DISCRIMINACAO_MAX, `Use no máximo ${DISCRIMINACAO_MAX} caracteres.`),
    })
    .superRefine((valores, ctx) => {
      if (!automatico) return;
      if (valores.regime === "") ctx.addIssue({ code: "custom", path: ["regime"], message: "Informe o regime tributário." });
      if (valores.municipio === "") ctx.addIssue({ code: "custom", path: ["municipio"], message: "Informe o código IBGE do município." });
    });
}

const texto = (valor: string | null) => valor ?? "";

export function valoresIniciais(config: ConfiguracaoNota): ConfiguracaoFiscalValues {
  return {
    padrao: String(config.padraoNfse ?? PADRAO_NFSE.Nacional),
    ambiente: String(config.ambiente ?? AMBIENTE_NFSE.Producao),
    regime: config.regimeTributario !== null ? String(config.regimeTributario) : "",
    municipio: texto(config.codigoMunicipioIbge),
    tributacaoNacional: texto(config.codigoTributacaoNacional),
    tributacaoMunicipal: texto(config.codigoTributacaoMunicipal),
    nbs: texto(config.codigoNbs),
    inscricao: texto(config.inscricaoMunicipal),
    aliquota: config.aliquotaIss !== null ? String(config.aliquotaIss).replace(".", ",") : "",
    issRetido: config.issRetido,
    discriminacao: texto(config.discriminacaoPadrao),
  };
}

// Corpo completo do PUT: o que a pessoa editou mais o que a tela não edita (modo, série, emissão automática).
// O padrão Municipal só aceita o modo Assistido.
export function toPayload(valores: ConfiguracaoFiscalValues, config: ConfiguracaoNota): ConfiguracaoNotaPayload {
  const padrao = Number(valores.padrao) as ConfiguracaoNotaPayload["padraoNfse"];
  const modo = padrao === PADRAO_NFSE.Municipal ? MODO_EMISSAO.Assistido : ((config.modoEmissao ?? MODO_EMISSAO.Assistido) as ConfiguracaoNotaPayload["modoEmissao"]);
  const aliquota = parseAliquota(valores.aliquota);
  const preenchido = (valor: string) => valor.trim() !== "";
  return {
    padraoNfse: padrao,
    modoEmissao: modo,
    ambiente: Number(valores.ambiente) as ConfiguracaoNotaPayload["ambiente"],
    ...(valores.regime !== "" && { regimeTributario: Number(valores.regime) as ConfiguracaoNotaPayload["regimeTributario"] }),
    ...(preenchido(valores.municipio) && { codigoMunicipioIbge: valores.municipio.trim() }),
    ...(preenchido(valores.tributacaoNacional) && { codigoTributacaoNacional: valores.tributacaoNacional.trim() }),
    ...(preenchido(valores.tributacaoMunicipal) && { codigoTributacaoMunicipal: valores.tributacaoMunicipal.trim() }),
    ...(preenchido(valores.nbs) && { codigoNbs: valores.nbs.trim() }),
    ...(preenchido(valores.inscricao) && { inscricaoMunicipal: valores.inscricao.trim() }),
    ...(aliquota !== null && { aliquotaIss: aliquota }),
    issRetido: valores.issRetido,
    ...(preenchido(valores.discriminacao) && { discriminacaoPadrao: valores.discriminacao.trim() }),
    ...(config.serie !== null && { serie: config.serie }),
    emissaoAutomatica: config.emissaoAutomatica,
  };
}
