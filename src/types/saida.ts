export type SaidaBuscaTipo = "placa" | "sequencial";

// A consulta aceita um único identificador; `valor` já vem normalizado (placa em maiúsculas, números só com dígitos).
export type SaidaBusca = {
  tipo: SaidaBuscaTipo;
  valor: string;
};

// O que o operador informou: o token do cupom é resolvido para uma busca antes de consultar a saída.
export type SaidaIdentificacao = SaidaBusca | { tipo: "token"; valor: string };

export type SaidaConsulta = {
  patioId: number;
  placa: string;
  categoria: number;
  modelo: string | null;
  cor: string | null;
  codigoTicket: number | string;
  sequencial: number;
  mensalista: boolean;
  // [A CONFIRMAR com o back] Sem o nome, o aviso de mensalista mostra só o título.
  mensalistaNome?: string | null;
  dataHoraEntrada: string;
  dataHoraSaida: string;
  minutosPermanencia: number;
  rotatividadeId: number | null;
  rotatividadeDescricao: string | null;
  regra: number | null;
  faixaMinutosLimite: number | null;
  horasAdicionais: number | null;
  // O que se cobra agora. Com pagamento antecipado, já sem o que foi pago antes. Em reais.
  valor: number;
  // [A CONFIRMAR com o back] Pagamento antecipado (ex.: Pix pelo comprovante do cliente); ausentes ou nulos quando não houve.
  // Em reais; `valorCalculado` é o devido agora, antes de descontar o antecipado.
  valorCalculado?: number | null;
  valorPermanencia?: number | null;
  valorServicos?: number | null;
  valorAntecipado?: number | null;
  // Mesmo código de `FORMA_PAGAMENTO` (2 = Pix).
  formaPagamentoAntecipado?: number | null;
  // ISO sem fuso.
  dataHoraAntecipado?: string | null;
};

export type SaidaPayload = {
  valor: number;
  formaPagamento: number;
};

export type SaidaRegistrada = {
  patioId: number;
  placa: string;
  dataHoraEntrada: string;
  dataHoraSaida: string;
  minutosPermanencia: number;
  valor: number;
  formaPagamento: number;
  // [A CONFIRMAR com o back] Código do recibo público; sem ele o recibo da tela sai sem QR.
  tokenRecibo?: string | null;
};
