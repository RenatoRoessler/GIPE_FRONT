import { formatBRL } from "@/lib/money";
import { FORMA_PAGAMENTO } from "@/types/caixa";
import type { FaixaAntecipado } from "@/types/recebimentoAntecipado";
import type { FormaSaida } from "../saida";

const MINUTOS_POR_HORA = 60;
const MINUTOS_PADRAO = 2 * MINUTOS_POR_HORA;

// "1h", "2h", "1h30" e, para a diária, "Diária".
export function rotuloDoPeriodo(faixa: Pick<FaixaAntecipado, "minutos" | "diaria">): string {
  if (faixa.diaria) {
    return "Diária";
  }
  const horas = Math.floor(faixa.minutos / MINUTOS_POR_HORA);
  const minutos = faixa.minutos % MINUTOS_POR_HORA;
  if (horas === 0) {
    return `${minutos}min`;
  }
  return minutos === 0 ? `${horas}h` : `${horas}h${String(minutos).padStart(2, "0")}`;
}

// "Até 2 horas", "Até 1 hora 30 min" e "Diária": o resumo e o nome acessível do período.
export function rotuloLongoDoPeriodo(faixa: Pick<FaixaAntecipado, "minutos" | "diaria">): string {
  if (faixa.diaria) {
    return "Diária";
  }
  const horas = Math.floor(faixa.minutos / MINUTOS_POR_HORA);
  const minutos = faixa.minutos % MINUTOS_POR_HORA;
  const partes: string[] = [];
  if (horas > 0) {
    partes.push(`${horas} ${horas === 1 ? "hora" : "horas"}`);
  }
  if (minutos > 0) {
    partes.push(`${minutos} min`);
  }
  return `Até ${partes.join(" ")}`;
}

export function textoLimite(faixa: Pick<FaixaAntecipado, "horaLimite" | "proximoDia">): string {
  return `Pode sair até ${faixa.horaLimite}${faixa.proximoDia ? " de amanhã" : ""}`;
}

// A faixa mais próxima de 2h; no empate, a menor.
export function faixaPadrao(faixas: FaixaAntecipado[]): FaixaAntecipado | null {
  let escolhida: FaixaAntecipado | null = null;
  for (const faixa of faixas) {
    if (!escolhida) {
      escolhida = faixa;
      continue;
    }
    const distancia = Math.abs(faixa.minutos - MINUTOS_PADRAO);
    const distanciaEscolhida = Math.abs(escolhida.minutos - MINUTOS_PADRAO);
    if (distancia < distanciaEscolhida || (distancia === distanciaEscolhida && faixa.minutos < escolhida.minutos)) {
      escolhida = faixa;
    }
  }
  return escolhida;
}

// Pix, quando a empresa aceita; senão a primeira forma aceita.
export function formaPadrao(opcoes: readonly FormaSaida[]): string | null {
  const pix = opcoes.find((opcao) => opcao.value === String(FORMA_PAGAMENTO.Pix));
  return (pix ?? opcoes[0])?.value ?? null;
}

const COMPLEMENTO_DA_FORMA: Record<string, string> = {
  [String(FORMA_PAGAMENTO.Dinheiro)]: "em dinheiro",
  [String(FORMA_PAGAMENTO.Pix)]: "no Pix",
  [String(FORMA_PAGAMENTO.CartaoCredito)]: "no crédito",
  [String(FORMA_PAGAMENTO.CartaoDebito)]: "no débito",
};

// "em dinheiro", "no Pix", "no crédito", "no débito".
export function complementoDaForma(forma: string): string {
  return COMPLEMENTO_DA_FORMA[forma] ?? "";
}

// "Receber R$ 10,00 no Pix".
export function textoBotao(valor: number, forma: string): string {
  return ["Receber", formatBRL(valor), complementoDaForma(forma)].filter(Boolean).join(" ");
}
