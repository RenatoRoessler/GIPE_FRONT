// Nota fiscal pedida pelo cliente, aguardando (ou já com) o lançamento da empresa.
// [A CONFIRMAR com o back] O formato das listas (`/nota-fiscal/pendentes` e `/nota-fiscal/lancadas`) não veio no contrato:
// todos os campos são opcionais e a tela mostra só os que existirem.
export type NotaFiscal = {
  notaFiscalId: number | null;
  valor: number | null;
  dataSolicitacao: string | null;
  dataLancamento: string | null;
  // Só dígitos (ou letras, no CNPJ alfanumérico); a tela formata.
  documento: string | null;
  email: string | null;
  placa: string | null;
};

// Corpo do POST /nota-fiscal/cliente/solicitar (público, sem login).
export type SolicitarNotaPayload = {
  // Código do recibo da saída paga (10 caracteres).
  token: string;
  // CPF ou CNPJ, só com os caracteres do documento; ausente quando o cliente não informa.
  documento?: string;
  // [A CONFIRMAR com o back] Nome (CPF) ou razão social (CNPJ); vai sempre que houver documento.
  nome?: string;
  email: string;
  // Igual ao valor do recibo, até 2 casas.
  valor: number;
};

// Resposta do POST: o que a confirmação do modal mostra.
export type NotaSolicitada = {
  notaFiscalId: number;
  valor: number;
  dataSolicitacao: string;
};

// Período da aba Lançadas, em "AAAA-MM-DD" (o formato do campo de data).
export type PeriodoNotas = {
  de: string;
  ate: string;
};

// Onde a nota de serviço é emitida (EPadraoNfse).
export const PADRAO_NFSE = { Nacional: 1, Municipal: 2 } as const;
// Quem monta e envia a nota (EModoEmissao). Automático exige certificado A1 e ainda não tem endpoint para enviá-lo.
export const MODO_EMISSAO = { Automatico: 1, Assistido: 2 } as const;
// Valida a nota (EAmbienteNfse).
export const AMBIENTE_NFSE = { Producao: 1, ProducaoRestrita: 2 } as const;

// Regime tributário da empresa (ERegimeTributario).
export const REGIME_TRIBUTARIO = { NaoOptanteSimples: 1, Mei: 2, MeEppSimples: 3 } as const;

// Corpo do PUT /nota-fiscal/configuracao. O PUT regrava tudo: o que não for enviado pode ser apagado.
export type ConfiguracaoNotaPayload = {
  padraoNfse: (typeof PADRAO_NFSE)[keyof typeof PADRAO_NFSE];
  modoEmissao: (typeof MODO_EMISSAO)[keyof typeof MODO_EMISSAO];
  ambiente: (typeof AMBIENTE_NFSE)[keyof typeof AMBIENTE_NFSE];
  regimeTributario?: (typeof REGIME_TRIBUTARIO)[keyof typeof REGIME_TRIBUTARIO];
  codigoMunicipioIbge?: string;
};

// Resposta do GET /nota-fiscal/configuracao. Com `configurada` falso, os campos são sugestões montadas pelo CNPJ e pelo CEP.
export type ConfiguracaoNota = {
  configurada: boolean;
  padraoNfse: number | null;
  regimeTributario: number | null;
  codigoMunicipioIbge: string | null;
};
