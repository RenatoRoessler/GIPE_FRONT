// Uma faixa da tabela de preço do pátio, já pronta para a tela.
export type FaixaAntecipado = {
  // Limite da faixa, em minutos.
  minutos: number;
  // Em reais, sempre maior que zero.
  valor: number;
  diaria: boolean;
  // "HH:MM": até que horas o cliente pode sair sem pagar a diferença.
  horaLimite: string;
  // O limite cai no dia seguinte ao da entrada.
  proximoDia: boolean;
};

// GET /patio/{idPatio}/tabela-preco, já convertida.
export type TabelaAntecipado = {
  patioId: number;
  descricao: string | null;
  faixas: FaixaAntecipado[];
};

// POST /patio/{idPatio}/pagamento-antecipado.
export type PagamentoAntecipadoPayload = {
  // Em reais.
  valor: number;
  // Código da forma de pagamento (`FORMA_PAGAMENTO`).
  formaPagamento: number;
};

// O que o operador acabou de receber, para a tela de confirmação.
export type RecebimentoResumo = {
  valor: number;
  // Código da forma de pagamento escolhida, como texto (valor do `OptionGroup`).
  forma: string;
  // "Pode sair até 19:20".
  limite: string;
};
