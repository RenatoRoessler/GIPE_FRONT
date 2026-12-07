import { inicioVigenciaDeHoje } from "@/components/precos/novoPreco";
import { parseMoney } from "@/lib/money";
import { EMPTY_PRECO_INFO, TIPO_CATEGORIA, TIPO_REGRA, type PrecoFormValues, type PrecoView } from "@/types/preco";

export interface FaixaDigitada {
  id: number;
  horas: string;
  valor: string;
}

export interface TabelaDigitada {
  faixas: FaixaDigitada[];
  periodoHoras: string;
  valorDiaria: string;
  adicional: string;
  toleranciaEntrada: string;
  toleranciaFaixa: string;
}

// Valores de exemplo do protótipo: o usuário só ajusta.
export const TABELA_INICIAL: TabelaDigitada = {
  faixas: [
    { id: 1, horas: "1", valor: "15,00" },
    { id: 2, horas: "2", valor: "25,00" },
    { id: 3, horas: "3", valor: "30,00" },
    { id: 4, horas: "4", valor: "35,00" },
    { id: 5, horas: "6", valor: "45,00" },
  ],
  periodoHoras: "12",
  valorDiaria: "50,00",
  adicional: "1,00",
  toleranciaEntrada: "10",
  toleranciaFaixa: "5",
};

// Texto vazio continua vazio, para a validação pedir o campo em vez de ler zero.
const emMinutos = (horas: string) => (horas.trim() === "" ? "" : String(Number(horas) * 60));

// Primeira tabela: todos os dias, o dia inteiro, para todas as categorias.
export function paraPreco(tabela: TabelaDigitada, agora: Date = new Date()): PrecoFormValues {
  return {
    info: {
      ...EMPTY_PRECO_INFO,
      descricao: "Padrão",
      inicioVigencia: inicioVigenciaDeHoje(agora),
      toleranciaEntradaMinutos: tabela.toleranciaEntrada,
      toleranciaAlteracaoFaixaMinutos: tabela.toleranciaFaixa,
      periodoDiaria: emMinutos(tabela.periodoHoras),
      valorDiaria: tabela.valorDiaria,
      valorAdicionalDiaria: tabela.adicional,
    },
    horarios: ["1", "2", "3", "4", "5", "6", "7"].map((diaSemana) => ({
      diaSemana,
      horaInicio: "00:00",
      horaFim: "23:59",
      dataInicio: "",
      dataFim: "",
      ativo: true,
    })),
    faixas: tabela.faixas.map((faixa) => ({ minutosLimite: emMinutos(faixa.horas), valor: faixa.valor, percentualConveniada: "" })),
    categorias: [TIPO_CATEGORIA.Todas],
  };
}

const numero = (texto: string) => {
  const valor = parseMoney(texto);
  return Number.isNaN(valor) ? 0 : valor;
};

// Só para o simulador: o que está digitado, no formato que a estimativa lê.
export function paraSimulacao(tabela: TabelaDigitada): PrecoView {
  return {
    rotatividadeId: 0,
    empresaConveniadaId: null,
    descricao: "",
    tipoRegra: TIPO_REGRA.Padrao,
    inicioVigencia: "",
    fimVigencia: null,
    toleranciaEntradaMinutos: numero(tabela.toleranciaEntrada),
    toleranciaAlteracaoFaixaMinutos: numero(tabela.toleranciaFaixa),
    periodoDiaria: numero(tabela.periodoHoras) * 60,
    valorDiaria: numero(tabela.valorDiaria),
    valorAdicionalDiaria: numero(tabela.adicional),
    ativo: true,
    regras: [],
    faixas: tabela.faixas
      .filter((faixa) => numero(faixa.horas) > 0)
      .map((faixa) => ({ minutosLimite: numero(faixa.horas) * 60, valor: numero(faixa.valor), percentualConveniada: null })),
    categorias: [TIPO_CATEGORIA.Todas],
  };
}
