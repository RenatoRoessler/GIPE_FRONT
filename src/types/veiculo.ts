import type { ServicoDoComprovante } from "./servico";

// "Todas" (99) existe só na tabela de preço e não é categoria de veículo.
export const CATEGORIA_VEICULO = {
  Moto: 1,
  CarroPequeno: 2,
  CarroMedio: 3,
  Caminhonete: 4,
  Caminhao: 5,
  CarroGrande: 6,
} as const;

export type CategoriaVeiculo = (typeof CATEGORIA_VEICULO)[keyof typeof CATEGORIA_VEICULO];

export const CATEGORIA_VEICULO_OPTIONS: { value: CategoriaVeiculo; label: string }[] = [
  { value: CATEGORIA_VEICULO.Moto, label: "Moto" },
  { value: CATEGORIA_VEICULO.CarroPequeno, label: "Carro pequeno" },
  { value: CATEGORIA_VEICULO.CarroMedio, label: "Carro médio" },
  { value: CATEGORIA_VEICULO.Caminhonete, label: "Caminhonete" },
  { value: CATEGORIA_VEICULO.Caminhao, label: "Caminhão" },
  { value: CATEGORIA_VEICULO.CarroGrande, label: "Carro grande" },
];

// Cores de pintura: dados do veículo, iguais nos dois temas (não são tokens de tema).
// [A CONFIRMAR] com o back o formato aceito em `cor` (aqui, o nome em caixa alta e sem acento).
export const CORES_VEICULO = [
  { value: "BRANCO", label: "Branco", color: "#FFFFFF" },
  { value: "PRETO", label: "Preto", color: "#1A1A1A" },
  { value: "PRATA", label: "Prata", color: "#C3C7CC" },
  { value: "CINZA", label: "Cinza", color: "#6E747C" },
  { value: "VERMELHO", label: "Vermelho", color: "#B3261E" },
  { value: "AZUL", label: "Azul", color: "#1F4FD6" },
  { value: "VERDE", label: "Verde", color: "#2E7D4F" },
  { value: "BEGE", label: "Bege", color: "#D8C7A3" },
] as const;

export type CorVeiculo = (typeof CORES_VEICULO)[number]["value"];

export const COR_PADRAO: CorVeiculo = "PRATA";

function semAcento(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

// A cor do cadastro de placas é texto livre: só vale se casar com uma das cores do enum.
export function matchCor(texto: string | null | undefined): CorVeiculo | null {
  if (!texto) {
    return null;
  }
  const normalizado = semAcento(texto).trim().toUpperCase();
  return CORES_VEICULO.find((cor) => cor.value === normalizado)?.value ?? null;
}

// Plano do mensalista dono da placa (GET /Veiculo/{placa}); só vem quando a placa pertence a um mensalista.
export type DadosMensalistaPlaca = {
  nome: string;
  descricaoTipoMensal?: string | null;
  dataProximoVencimento?: string | null;
  diasParaVencimento?: number | null;
  toleranciaDiasAtraso?: number | null;
  situacao?: string | null;
  // Horário contratado ("HH:mm").
  intervaloPermitido?: { de: string; ate: string } | null;
  diasSemana?: Record<"domingo" | "segunda" | "terca" | "quarta" | "quinta" | "sexta" | "sabado", boolean> | null;
};

export type PlacaConsulta = {
  placa: string;
  encontrado: boolean;
  origem: string | null;
  modelo: string | null;
  cor: string | null;
  categoria: number | null;
  // `true` só quando a entrada vale como mensalista agora; a placa de mensalista fora do plano (ex.: fora do horário
  // contratado) vem com `false` e `dadosMensalista` preenchido, e entra como rotativo.
  mensalista?: boolean;
  dadosMensalista?: DadosMensalistaPlaca | null;
};

export type ModeloVeiculo = {
  modeloId: number;
  nome: string;
  categoria: number;
};

export type EntradaPayload = {
  placa: string;
  categoria: number;
  mensalista: boolean;
  // Ausentes quando a empresa não exige o campo e ele não foi informado.
  modelo?: string;
  cor?: CorVeiculo;
  // Inteiro de 1 a 999. [A CONFIRMAR com o back] nome do campo. Só vai quando a empresa o exige e a entrada não é de mensalista.
  prisma?: number;
};

export type EntradaRegistrada = {
  patioId: number;
  placa: string;
  categoria: number;
  codigoTicket: number | string;
  sequencial: number;
  mensalista: boolean;
  modelo: string | null;
  cor: string | null;
  dataHoraEntrada: string;
  rotatividadeId: number | null;
  rotatividadeDescricao: string | null;
  usuarioIdEntrada: number;
  usuarioEntrada: string;
  // Identifica a entrada na página pública do comprovante.
  token: string;
  // Inteiro de 1 a 999; ausente quando a empresa não usa o prisma. [A CONFIRMAR com o back] se a resposta o traz.
  prisma?: number | null;
};

// GET /Patio/recibo/cliente?token=... (público): o recibo de uma saída já registrada.
export type ReciboCliente = {
  cnpj: string;
  razaoSocial: string;
  endereco: string | null;
  telefone: string | null;
  placa: string;
  modelo: string | null;
  // Texto livre: entradas antigas não seguem o enum de cores.
  cor: string | null;
  categoriaId: number;
  categoriaNome: string;
  // ISO sem fuso, com 6 casas decimais.
  dataEntrada: string;
  dataSaida: string;
  minutosPermanencia: number;
  permanencia: string;
  // Em reais (15100.00 = R$ 15.100,00), confirmado com o back.
  valor: number;
  formaPagamento: number;
  descricaoFormaPagamento: string | null;
  token: string;
  notaFiscalSolicitada: boolean;
  // [A CONFIRMAR com o back] O exemplo não traz o campo; sem ele, valor zero é tratado como sem cobrança.
  mensalista?: boolean;
  // Gorjeta digital ao operador. Ausente ou nula quando a empresa não a oferece (e o cliente não escolheu nenhuma).
  gorjeta?: GorjetaRecibo | null;
};

// 1 = Pendente, 2 = Paga (definido pelo back).
export type GorjetaStatus = 1 | 2;

// Bloco `gorjeta` do recibo: o que o cliente pode escolher e, havendo escolha, em que pé ela está. Valores em reais.
export type GorjetaRecibo = {
  // Primeiro nome de quem deu a saída.
  operador: string;
  // Valores sugeridos (padrão 1, 2 e 5); o front soma "Outro".
  sugestoes: number[];
  valorMinimo: number;
  valorMaximo: number;
  // Ainda pode escolher: dentro do prazo e sem gorjeta paga.
  disponivel: boolean;
  gorjetaId: number | null;
  valor: number | null;
  status: GorjetaStatus | null;
};

// Resposta de POST /Gorjeta/cliente. `pedido` nulo = a empresa não tem conta de recebimento conectada (sem Pix).
// Reaproveita o pedido de Pix do ticket (sem `cobreAte` e `idPix`) para alimentar a mesma tela de pagamento.
export type GorjetaEscolhida = {
  gorjetaId: number | null;
  pedido: PagamentoPixPedido | null;
};

// GET /Patio/comprovante/cliente?token=...
export type ProximaFaixa = {
  // ISO sem fuso.
  dataHora: string;
  valor: number;
};

// 1 = Pendente, 2 = Pago (definido pelo back).
export type PagamentoDigitalStatus = 1 | 2;

// Bloco `pagamentoDigital` do comprovante: diz se o cliente pode pagar por Pix e, havendo pedido, em que pé ele está.
// [A CONFIRMAR com o back] Nomes e presença dos campos; valores em reais. `undefined` = não informado; `null` = informado vazio.
export type PagamentoDigital = {
  disponivel: boolean;
  status?: PagamentoDigitalStatus | null;
  valor?: number | null;
  // Até quando o valor cobre a permanência (ISO sem fuso); `null` se o valor não sobe mais.
  cobreAte?: string | null;
  pagoEm?: string | null;
  idPix?: string | null;
};

// POST /Patio/comprovante/cliente/pagamento { token }: o mesmo Pix é devolvido enquanto ele estiver válido.
// [A CONFIRMAR com o back] Nomes do código copia e cola (BR Code) e da validade.
export type PagamentoPixPedido = {
  status: PagamentoDigitalStatus;
  valor: number;
  cobreAte: string | null;
  copiaECola: string;
  // Quando o código deixa de valer (ISO sem fuso).
  expiraEm: string;
  idPix: string | null;
};

// GET /Patio/comprovante/cliente/situacao?token=...: diz se o veículo do ticket já saiu.
// [A CONFIRMAR com o back] Nomes dos campos (vêm da descrição do endpoint, sem exemplo de resposta).
export type SituacaoComprovante = {
  // 1 = veículo no pátio; 2 = saída registrada.
  situacao: 1 | 2;
  // Código do recibo; nulo quando a saída não teve valor (tolerância, mensalista ou convênio).
  tokenRecibo: string | null;
  // ISO sem fuso.
  dataHoraSaida: string | null;
};

export type ComprovanteCliente = {
  cnpj: string;
  razaoSocial: string;
  endereco: string | null;
  telefone: string | null;
  placa: string;
  modelo: string | null;
  // Texto livre: entradas antigas não seguem o enum de cores.
  cor: string | null;
  categoriaId: number;
  categoriaDescricao: string;
  // ISO sem fuso; a consulta vem com 7 casas decimais.
  dataHoraEntrada: string;
  dataHoraConsulta: string;
  minutosPermanencia: number;
  permanencia: string;
  sequencial: number;
  token: string;
  valorAtual: number;
  // Quando o valor muda para a faixa seguinte da tabela; ausente/nulo se não houver próxima faixa. Valor em reais.
  proximaFaixa?: ProximaFaixa | null;
  // [A CONFIRMAR com o back] Ausentes enquanto o comprovante público não devolver os serviços do veículo.
  servicos?: ServicoDoComprovante[];
  // Em reais; soma dos serviços não cancelados.
  valorServicos?: number;
  // Ausente quando a empresa não tem recebimento digital.
  pagamentoDigital?: PagamentoDigital;
};

// GET /Patio/comprovante/cliente/placa?empresa=...&placa=...: o mesmo comprovante, localizado pela placa; devolve também o prisma.
export type ComprovantePorPlaca = ComprovanteCliente & { prisma?: number | null };
