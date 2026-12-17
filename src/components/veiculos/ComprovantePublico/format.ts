import { formatDateTime, formatTime } from "@/components/caixa/format";
import { parseApiDate } from "@/lib/date";

// Usa os minutos (número) em vez da string da API para controlar o formato: "1h 05min".
export function formatPermanencia(minutos: number): string {
  const total = Number.isFinite(minutos) && minutos > 0 ? Math.floor(minutos) : 0;
  const horas = Math.floor(total / 60);
  const resto = String(total % 60).padStart(2, "0");
  return `${horas}h ${resto}min`;
}

// "46 min" abaixo de uma hora; a partir dela "1h 12min".
export function formatPermanenciaCurta(minutos: number): string {
  const total = Number.isFinite(minutos) && minutos > 0 ? Math.floor(minutos) : 0;
  return total < 60 ? `${total} min` : formatPermanencia(total);
}

// "Hoje, 08:14" quando é o mesmo dia do relógio do servidor; senão a data completa ("16/12/2026, 08:14").
// `hoje` troca o prefixo do mesmo dia (ex.: "hoje às").
export function rotuloDaEntrada(iso: string, agoraServidorMs: number, hoje = "Hoje,"): string {
  const data = parseApiDate(iso);
  if (!data) {
    return "—";
  }
  const agora = new Date(agoraServidorMs);
  const mesmoDia = data.toDateString() === agora.toDateString();
  if (!mesmoDia) {
    return formatDateTime(iso);
  }
  return `${hoje} ${formatTime(iso)}`;
}
