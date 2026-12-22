import { normalizeDocumento } from "@/lib/documento";
import { formatDataApi } from "@/lib/periodoNotas";
import type { ConfiguracaoNota, ConfiguracaoNotaPayload, DetalheNota, HistoricoNota, LancamentoPayload, NotaFiscal, NotaSolicitada, PeriodoNotas, SolicitarNotaPayload } from "@/types/notaFiscal";
import { api } from "../client";

function texto(valor: unknown): string | null {
  return typeof valor === "string" && valor.trim() !== "" ? valor : null;
}

function numero(valor: unknown): number | null {
  return typeof valor === "number" && Number.isFinite(valor) ? valor : null;
}

// Leitura tolerante: campo ausente vira nulo, nunca "null" em texto.
export function fromNotaResponse(dto: Record<string, unknown>): NotaFiscal {
  return {
    notaFiscalId: numero(dto.notaFiscalId),
    valor: numero(dto.valor),
    dataSolicitacao: texto(dto.dataSolicitacao),
    dataLancamento: texto(dto.dataLancamento),
    documento: texto(dto.documento),
    nome: texto(dto.nome),
    email: texto(dto.email),
    placa: texto(dto.placa),
    servico: texto(dto.servico),
    descricaoFormaPagamento: texto(dto.descricaoFormaPagamento),
    numeroNfse: texto(dto.numeroNfse),
    chaveAcesso: texto(dto.chaveAcesso),
    codigoVerificacao: texto(dto.codigoVerificacao),
    dataEmissaoNfse: texto(dto.dataEmissaoNfse),
    possuiPdf: dto.possuiPdf === true,
    nfseEmissaoGuid: texto(dto.nfseEmissaoGuid),
  };
}

export function fromHistoricoResponse(dto: Record<string, unknown>): HistoricoNota {
  return {
    tipo: numero(dto.tipo),
    descricao: texto(dto.descricao) ?? "",
    numeroNfse: texto(dto.numeroNfse),
    motivo: texto(dto.motivo),
    responsavel: texto(dto.responsavel),
    data: texto(dto.data),
  };
}

// A resposta pode ser a lista direta ou um envelope com a lista dentro.
function paraLista(data: unknown): Record<string, unknown>[] {
  const itens = Array.isArray(data)
    ? data
    : data && typeof data === "object"
      ? ((data as Record<string, unknown>).itens ?? (data as Record<string, unknown>).items ?? (data as Record<string, unknown>).data)
      : [];
  return Array.isArray(itens) ? itens.filter((item): item is Record<string, unknown> => !!item && typeof item === "object") : [];
}

// Solicitações dos clientes ainda sem lançamento pela empresa. Exige login.
export async function listNotasPendentes(): Promise<NotaFiscal[]> {
  const { data } = await api.get<unknown>("/nota-fiscal/pendentes");
  return paraLista(data).map(fromNotaResponse);
}

// Notas já lançadas no período. As datas vão como no contrato ("2026/10/01"). Exige login.
export async function listNotasLancadas(periodo: PeriodoNotas): Promise<NotaFiscal[]> {
  const { data } = await api.get<unknown>("/nota-fiscal/lancadas", {
    params: { dataInicio: formatDataApi(periodo.de), dataFim: formatDataApi(periodo.ate) },
  });
  return paraLista(data).map(fromNotaResponse);
}

// Detalhe do pedido com o histórico (mais recente primeiro fica por conta da tela). Exige login.
export async function getNota(notaFiscalId: number): Promise<DetalheNota> {
  const { data } = await api.get<Record<string, unknown>>(`/nota-fiscal/${notaFiscalId}`);
  const pedido = data?.pedido && typeof data.pedido === "object" ? (data.pedido as Record<string, unknown>) : {};
  return { pedido: fromNotaResponse(pedido), historico: paraLista(data?.historico).map(fromHistoricoResponse) };
}

// Corpo multipart do lançamento: campos vazios ficam de fora, o documento vai sem máscara e a data ao meio-dia
// (o fuso não pode virar o dia anterior). Nunca grava nada em log.
export function toLancamentoFormData(input: LancamentoPayload): FormData {
  const form = new FormData();
  const adicionar = (campo: string, valor: string) => {
    if (valor.trim() !== "") form.append(campo, valor.trim());
  };
  adicionar("NumeroNfse", input.numero);
  adicionar("DataEmissao", input.dataEmissao ? `${input.dataEmissao}T12:00:00` : "");
  adicionar("Nome", input.nome);
  adicionar("Documento", normalizeDocumento(input.documento));
  adicionar("CodigoVerificacao", input.codigoVerificacao);
  adicionar("ChaveAcesso", input.chaveAcesso);
  if (input.pdf) form.append("Pdf", input.pdf);
  return form;
}

// Lança a nota emitida no portal para o pedido do cliente. Exige login.
export async function lancarNota(notaFiscalId: number, input: LancamentoPayload): Promise<void> {
  await api.post(`/nota-fiscal/${notaFiscalId}/lancamento`, toLancamentoFormData(input));
}

// Corrige os dados de um lançamento manual. Exige login.
export async function editarLancamento(notaFiscalId: number, input: LancamentoPayload): Promise<void> {
  await api.put(`/nota-fiscal/${notaFiscalId}/lancamento`, toLancamentoFormData(input));
}

// A nota volta para Pendentes e o histórico é mantido. Não cancela a nota no portal.
export async function desfazerLancamento(notaFiscalId: number, motivo: string): Promise<void> {
  await api.post(`/nota-fiscal/${notaFiscalId}/desfazer-lancamento`, { motivo: motivo.trim() });
}

export async function descartarNota(notaFiscalId: number): Promise<void> {
  await api.post(`/nota-fiscal/${notaFiscalId}/descartar`);
}

export async function restaurarNota(notaFiscalId: number): Promise<void> {
  await api.post(`/nota-fiscal/${notaFiscalId}/restaurar`);
}

type SolicitarNotaInput = { token: string; documento: string; nome?: string; email: string; valor: number };

// Corpo do POST: o documento só vai quando informado e só com os seus caracteres, sem máscara.
export function toSolicitarPayload(input: SolicitarNotaInput): SolicitarNotaPayload {
  const documento = normalizeDocumento(input.documento);
  const nome = input.nome?.trim() ?? "";
  return {
    token: input.token,
    ...(documento !== "" && { documento }),
    ...(documento !== "" && nome !== "" && { nome }),
    email: input.email.trim(),
    valor: Math.round(input.valor * 100) / 100,
  };
}

// Público (sem login): o cliente pede a nota de uma saída paga; a solicitação fica pendente de lançamento na empresa.
export async function solicitarNotaFiscal(input: SolicitarNotaInput): Promise<NotaSolicitada> {
  const { data } = await api.post<NotaSolicitada>("/nota-fiscal/cliente/solicitar", toSolicitarPayload(input));
  return data;
}

// Como a empresa emite a nota de serviço. Exige login.
export async function salvarConfiguracaoNota(payload: ConfiguracaoNotaPayload): Promise<void> {
  await api.put("/nota-fiscal/configuracao", payload);
}

// Não grava nada. Sem configuração salva, traz sugestões montadas pelo CNPJ e pelo CEP (consulta externa, pode demorar).
export async function getConfiguracaoNota(): Promise<ConfiguracaoNota> {
  const { data } = await api.get<Record<string, unknown>>("/nota-fiscal/configuracao");
  const dto = data ?? {};
  // Código IBGE pode vir como número ou como texto.
  const municipio = texto(dto.codigoMunicipioIbge) ?? (numero(dto.codigoMunicipioIbge) !== null ? String(dto.codigoMunicipioIbge) : null);
  return {
    configurada: dto.configurada === true,
    cnpj: texto(dto.cnpj),
    razaoSocial: texto(dto.razaoSocial),
    padraoNfse: numero(dto.padraoNfse),
    modoEmissao: numero(dto.modoEmissao),
    ambiente: numero(dto.ambiente),
    regimeTributario: numero(dto.regimeTributario),
    codigoMunicipioIbge: municipio,
    inscricaoMunicipal: texto(dto.inscricaoMunicipal),
    codigoTributacaoNacional: texto(dto.codigoTributacaoNacional),
    codigoTributacaoMunicipal: texto(dto.codigoTributacaoMunicipal),
    codigoNbs: texto(dto.codigoNbs),
    aliquotaIss: numero(dto.aliquotaIss),
    issRetido: dto.issRetido === true,
    discriminacaoPadrao: texto(dto.discriminacaoPadrao),
    serie: texto(dto.serie),
    emissaoAutomatica: dto.emissaoAutomatica === true,
    possuiCertificado: dto.possuiCertificado === true,
    certificadoValidade: texto(dto.certificadoValidade),
    camposSugeridos: Array.isArray(dto.camposSugeridos) ? dto.camposSugeridos.filter((campo): campo is string => typeof campo === "string") : [],
  };
}
