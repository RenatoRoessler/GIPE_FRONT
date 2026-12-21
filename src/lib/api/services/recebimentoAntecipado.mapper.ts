import type { FaixaAntecipado, TabelaAntecipado } from "@/types/recebimentoAntecipado";
import { toNumber, toText } from "./mapperUtils";

type Bruto = Record<string, unknown>;

function comoObjeto(valor: unknown): Bruto | null {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor) ? (valor as Bruto) : null;
}

// "18:20" e "18:20:00" viram "18:20"; qualquer outra coisa é ilegível.
function toHoraMinuto(valor: unknown): string | null {
  const texto = toText(valor);
  const partes = texto?.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!partes) {
    return null;
  }
  const hora = Number(partes[1]);
  const minuto = Number(partes[2]);
  return hora <= 23 && minuto <= 59 ? `${String(hora).padStart(2, "0")}:${partes[2]}` : null;
}

// Hora e minuto da entrada, lidos do texto (a data do back vem sem fuso: não passa por `Date`).
function horaMinutoDaEntrada(dataHoraEntrada: string): string | null {
  return toHoraMinuto(dataHoraEntrada.match(/[T ](\d{2}:\d{2})/)?.[1]);
}

function fromFaixa(bruta: unknown, horaEntrada: string | null): FaixaAntecipado | null {
  const faixa = comoObjeto(bruta);
  const minutos = toNumber(faixa?.minutosLimite);
  const valor = toNumber(faixa?.valor);
  const horaLimite = toHoraMinuto(faixa?.horaLimiteSaida);
  if (!faixa || minutos === null || minutos <= 0 || valor === null || valor <= 0 || horaLimite === null) {
    return null;
  }
  return {
    minutos,
    valor,
    diaria: faixa.diaria === true,
    horaLimite,
    // Limite igual à hora da entrada é 24h exatas depois.
    proximoDia: horaEntrada !== null && horaLimite <= horaEntrada,
  };
}

// Resposta fora do formato vira tabela sem faixas (estado "vazio"), sem derrubar a tela.
export function fromTabelaAntecipado(data: unknown, dataHoraEntrada: string): TabelaAntecipado {
  const tabela = comoObjeto(data);
  const horaEntrada = horaMinutoDaEntrada(dataHoraEntrada);
  const brutas = Array.isArray(tabela?.faixas) ? tabela.faixas : [];
  return {
    patioId: toNumber(tabela?.patioId) ?? 0,
    descricao: toText(tabela?.rotatividadeDescricao),
    faixas: brutas
      .map((bruta) => fromFaixa(bruta, horaEntrada))
      .filter((faixa): faixa is FaixaAntecipado => faixa !== null)
      .sort((a, b) => a.minutos - b.minutos),
  };
}
