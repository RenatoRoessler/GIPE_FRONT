// Área do mensalista (app do cliente). Os nomes dos campos vêm das descrições do Swagger (`mensalista-area/*`);
// [A CONFIRMAR] com respostas reais: os mapeadores são tolerantes.

export type ContaMensalista = {
  nome: string;
  tipoPessoa: number;
  documentoMascarado: string;
  emailMascarado: string;
};

export type SessaoRespondida = {
  accessToken: string | null;
  refreshToken: string | null;
  // false: a senha foi gravada, mas o documento ainda não tem contrato aceito.
  autenticado: boolean;
};

export type AcessoPeloLink = ContaMensalista & { possuiSenha: boolean; expiracao: string | null };

export type ProximaFaixaCliente = { dataHora: string; valor: number };

export type VeiculoNoPatio = {
  mensalistaId: number;
  estacionamento: string;
  tipoMensal: string;
  avulso: boolean;
  placa: string;
  modelo: string;
  cor: string;
  dataHoraEntrada: string | null;
  permanencia: string;
  sequencial: number | null;
  prisma: number | null;
  token: string;
  valorAtual: number | null;
  proximaFaixa: ProximaFaixaCliente | null;
};

export type Situacao = "EM_DIA" | "VENCENDO" | "VENCIDA" | "AGUARDANDO_PRIMEIRO_PAGAMENTO" | "REATIVACAO_LIBERADA" | "INATIVO";

export type EstadoCobranca = {
  situacao: Situacao;
  situacaoTexto: string;
  pagamentoDigitalDisponivel: boolean;
  pagamentoAbreEm: string | null;
};

export type ContratoResumo = EstadoCobranca & {
  mensalistaId: number;
  estacionamento: string;
  tipoMensal: string;
  valorMensalidade: number;
  placas: string[];
  ativo: boolean;
  proximoVencimento: string | null;
  valorPendente: number | null;
};

export type PatioMensalista = { veiculos: VeiculoNoPatio[]; cobrancasParaPagar: Cobranca[] };

export type VeiculoDoContrato = { placa: string; modelo: string; cor: string; categoria: string };

export type ContratoDetalhe = ContratoResumo & {
  contratante: { nome: string; tipoPessoa: number; documento: string };
  dataAceite: string | null;
  diaVencimento: number | null;
  // Nomes dos dias, já prontos para a tela.
  dias: string;
  horario: string | null;
  quantidadeVagas: number | null;
  veiculos: VeiculoDoContrato[];
};

export type TextoContrato = { titulo: string; versao: string; conteudo: string; hash: string; dataAceite: string | null };

export type Passagem = {
  placa: string;
  estacionamento: string;
  tipoMensal: string;
  dataHoraEntrada: string;
  dataHoraSaida: string | null;
  saidaEmOutroDia: boolean;
  permanencia: string;
  avulso: boolean;
  valorPago: number | null;
};

export type PeriodoUtilizacao = "atual" | "anterior" | "3m";

export type Utilizacao = {
  inicio: string | null;
  fim: string | null;
  totalEntradas: number;
  tempoNoPatio: string;
  noPatio: Passagem[];
  dias: { data: string; passagens: Passagem[] }[];
  limitado: boolean;
};

export type Cobranca = {
  mensalistaId: number;
  estacionamento: string;
  tipoMensal: string;
  vencimento: string | null;
  dataPagamento: string | null;
  valor: number;
  // Texto da situação ou do status, já pronto para a tela.
  situacaoTexto: string;
  situacao: string;
  formaPagamento: string;
  pagamentoDigitalDisponivel: boolean;
  pagamentoAbreEm: string | null;
};

export type Cobrancas = { emAberto: Cobranca[]; historico: Cobranca[] };

export const STATUS_PIX = { Pendente: 1, Pago: 2, Cancelado: 3, PagoDepoisDaBaixa: 4 } as const;

export type PixGerado = { id: string; valor: number; copiaCola: string; expiracao: string | null };

export type SituacaoPix = { status: number; pago: boolean; expirado: boolean; copiaCola: string | null; expiracao: string | null };
