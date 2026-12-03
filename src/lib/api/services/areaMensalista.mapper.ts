// [A CONFIRMAR] O Swagger descreve as respostas só em texto: a leitura é tolerante e aceita as variações prováveis.
// Este é o primeiro lugar a ajustar quando houver respostas reais.
import { toNumber, toText } from "./mapperUtils";
import type {
  AcessoPeloLink,
  Cobranca,
  Cobrancas,
  ContaMensalista,
  ContratoDetalhe,
  ContratoResumo,
  Passagem,
  PatioMensalista,
  PixGerado,
  SessaoRespondida,
  Situacao,
  SituacaoPix,
  TextoContrato,
  Utilizacao,
  VeiculoNoPatio,
} from "@/types/areaMensalista";

type Dto = Record<string, unknown>;

const obj = (value: unknown): Dto => (typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Dto) : {});
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown): string => (typeof value === "number" ? String(value) : (toText(value) ?? ""));
const num = (value: unknown): number => toNumber(value) ?? 0;

// O estacionamento pode vir como texto ou como objeto.
function nomeEstacionamento(value: unknown): string {
  if (typeof value === "string") return value;
  const dto = obj(value);
  return text(dto.nomeFantasia) || text(dto.razaoSocial) || text(dto.nome);
}

export function fromConta(data: unknown): ContaMensalista {
  const dto = obj(data);
  return {
    nome: text(dto.nome),
    tipoPessoa: num(dto.tipoPessoa) || 1,
    documentoMascarado: text(dto.documentoMascarado) || text(dto.documento),
    emailMascarado: text(dto.emailMascarado) || text(dto.email),
  };
}

export function fromSessao(data: unknown): SessaoRespondida {
  const dto = obj(data);
  const accessToken = toText(dto.accessToken);
  return {
    accessToken,
    refreshToken: toText(dto.refreshToken),
    autenticado: dto.authenticated !== false && Boolean(accessToken),
  };
}

export function fromAcesso(data: unknown): AcessoPeloLink {
  const dto = obj(data);
  return { ...fromConta(dto), possuiSenha: dto.possuiSenha === true, expiracao: toText(dto.expiracao) };
}

export function fromVeiculo(data: unknown): VeiculoNoPatio {
  const dto = obj(data);
  const comprovante = obj(dto.comprovante);
  const veiculo = { ...comprovante, ...obj(comprovante.veiculo) };
  const faixa = obj(comprovante.proximaFaixa);
  const faixaData = toText(faixa.dataHora);
  return {
    mensalistaId: num(dto.mensalistaId),
    estacionamento: nomeEstacionamento(dto.estacionamento ?? comprovante.estacionamento) || text(comprovante.razaoSocial),
    tipoMensal: text(dto.tipoMensal),
    avulso: dto.avulso === true,
    placa: text(veiculo.placa),
    modelo: text(veiculo.modelo),
    cor: text(veiculo.cor),
    dataHoraEntrada: toText(comprovante.dataHoraEntrada),
    permanencia: text(comprovante.permanencia),
    sequencial: toNumber(comprovante.sequencial),
    prisma: toNumber(comprovante.prisma),
    token: text(comprovante.token),
    valorAtual: toNumber(comprovante.valorAtual),
    proximaFaixa: faixaData ? { dataHora: faixaData, valor: num(faixa.valor) } : null,
  };
}

export function fromCobranca(data: unknown): Cobranca {
  const dto = obj(data);
  return {
    mensalistaId: num(dto.mensalistaId),
    estacionamento: nomeEstacionamento(dto.estacionamento),
    tipoMensal: text(dto.tipoMensal),
    vencimento: toText(dto.vencimento) ?? toText(dto.dataVencimento) ?? toText(dto.proximoVencimento),
    dataPagamento: toText(dto.dataPagamento),
    valor: num(dto.valor ?? dto.valorPendente ?? dto.valorPago),
    situacao: text(dto.situacao),
    situacaoTexto: text(dto.situacaoTexto) || text(dto.statusDescricao),
    formaPagamento: text(dto.formaPagamentoDescricao),
    pagamentoDigitalDisponivel: dto.pagamentoDigitalDisponivel === true,
    pagamentoAbreEm: toText(dto.pagamentoAbreEm),
  };
}

export function fromPatio(data: unknown): PatioMensalista {
  const dto = obj(data);
  return {
    veiculos: list(Array.isArray(data) ? data : dto.veiculos).map(fromVeiculo),
    cobrancasParaPagar: list(dto.cobrancasParaPagar).map(fromCobranca),
  };
}

export function fromContrato(data: unknown, estacionamento = ""): ContratoResumo {
  const dto = obj(data);
  return {
    mensalistaId: num(dto.mensalistaId),
    estacionamento: nomeEstacionamento(dto.estacionamento) || estacionamento,
    tipoMensal: text(dto.tipoMensal) || text(obj(dto.tipo).nome),
    valorMensalidade: num(dto.valorMensalidade ?? obj(dto.tipo).valor),
    placas: list(dto.placas).map((placa) => text(typeof placa === "string" ? placa : obj(placa).placa)),
    ativo: dto.ativo === true,
    situacao: (text(dto.situacao) || "INATIVO") as Situacao,
    situacaoTexto: text(dto.situacaoTexto),
    proximoVencimento: toText(dto.proximoVencimento),
    valorPendente: toNumber(dto.valorPendente),
    pagamentoDigitalDisponivel: dto.pagamentoDigitalDisponivel === true,
    pagamentoAbreEm: toText(dto.pagamentoAbreEm),
  };
}

// Aceita a lista plana ou agrupada por estacionamento.
export function fromContratos(data: unknown): ContratoResumo[] {
  const dto = obj(data);
  const itens = list(Array.isArray(data) ? data : (dto.estacionamentos ?? dto.grupos ?? dto.contratos));
  return itens.flatMap((item) => {
    const grupo = obj(item);
    if (!Array.isArray(grupo.contratos)) return [fromContrato(item)];
    const nome = nomeEstacionamento(grupo.estacionamento ?? grupo);
    return grupo.contratos.map((contrato) => fromContrato(contrato, nome));
  });
}

export function fromDetalhe(data: unknown): ContratoDetalhe {
  const dto = obj(data);
  const contratante = obj(dto.contratante);
  const contrato = obj(dto.contrato);
  const tipo = obj(dto.tipo);
  const pendente = obj(dto.cobrancaPendente);
  const entrada = toText(tipo.horarioEntrada);
  const saida = toText(tipo.horarioSaida);
  const veiculos = list(dto.veiculos).map((item) => {
    const veiculo = obj(item);
    return {
      placa: text(veiculo.placa),
      modelo: text(veiculo.modelo),
      cor: text(veiculo.cor),
      categoria: typeof veiculo.categoria === "string" ? veiculo.categoria : text(veiculo.categoriaDescricao),
    };
  });
  const resumo = fromContrato(dto);
  return {
    ...resumo,
    placas: veiculos.map((v) => v.placa),
    proximoVencimento: resumo.proximoVencimento ?? toText(pendente.vencimento) ?? toText(pendente.dataVencimento),
    valorPendente: resumo.valorPendente ?? toNumber(pendente.valor),
    contratante: { nome: text(contratante.nome), tipoPessoa: num(contratante.tipoPessoa) || 1, documento: text(contratante.documento) },
    dataAceite: toText(contrato.dataAceite),
    diaVencimento: toNumber(contrato.diaVencimento),
    dias: Array.isArray(tipo.diasSemana) ? tipo.diasSemana.map(text).join(", ") : text(tipo.diasSemana),
    horario: entrada && saida ? `${entrada} às ${saida}` : null,
    quantidadeVagas: toNumber(tipo.quantidadeVagas),
    veiculos,
  };
}

export function fromTexto(data: unknown): TextoContrato {
  const dto = obj(data);
  return {
    titulo: text(dto.titulo),
    versao: text(dto.versao),
    conteudo: text(dto.conteudo),
    hash: text(dto.hash),
    dataAceite: toText(dto.dataAceite),
  };
}

function fromPassagem(data: unknown): Passagem {
  const dto = obj(data);
  return {
    placa: text(dto.placa),
    estacionamento: nomeEstacionamento(dto.estacionamento),
    tipoMensal: text(dto.tipoMensal),
    dataHoraEntrada: text(dto.dataHoraEntrada),
    dataHoraSaida: toText(dto.dataHoraSaida),
    saidaEmOutroDia: dto.saidaEmOutroDia === true,
    permanencia: text(dto.permanencia),
    avulso: dto.avulso === true,
    valorPago: toNumber(dto.valorPago),
  };
}

export function fromUtilizacao(data: unknown): Utilizacao {
  const dto = obj(data);
  return {
    inicio: toText(dto.inicio),
    fim: toText(dto.fim),
    totalEntradas: num(dto.totalEntradas),
    tempoNoPatio: text(dto.tempoNoPatio),
    noPatio: list(dto.noPatio).map(fromPassagem),
    dias: list(dto.dias).map((dia) => ({ data: text(obj(dia).data), passagens: list(obj(dia).passagens).map(fromPassagem) })),
    limitado: dto.limitado === true,
  };
}

export function fromCobrancas(data: unknown): Cobrancas {
  const dto = obj(data);
  return { emAberto: list(dto.emAberto).map(fromCobranca), historico: list(dto.historico).map(fromCobranca) };
}

export function fromPixGerado(data: unknown): PixGerado {
  const dto = obj(data);
  return {
    id: text(dto.mensalistaPagamentoDigitalId),
    valor: num(dto.valor),
    copiaCola: text(dto.pixCopiaCola),
    expiracao: toText(dto.pixExpiracao),
  };
}

export function fromSituacaoPix(data: unknown): SituacaoPix {
  const dto = obj(data);
  return {
    status: num(dto.status) || 1,
    pago: dto.pago === true,
    expirado: dto.expirado === true,
    copiaCola: toText(dto.pixCopiaCola),
    expiracao: toText(dto.pixExpiracao),
  };
}
