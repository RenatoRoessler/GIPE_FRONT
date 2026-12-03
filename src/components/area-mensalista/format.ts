import type { StatusBadgeTone } from "@/components/ui/StatusBadge/StatusBadge.styles";
import type { Situacao } from "@/types/areaMensalista";

// As datas são lidas do texto ISO, sem conversão de fuso.
const partes = (iso: string | null) => /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}:\d{2}))?/.exec(iso ?? "");

export function diaMes(iso: string | null): string {
  const p = partes(iso);
  return p ? `${p[3]}/${p[2]}` : "—";
}

export function dataCompleta(iso: string | null): string {
  const p = partes(iso);
  return p ? `${p[3]}/${p[2]}/${p[1]}` : "—";
}

export function hora(iso: string | null): string {
  return partes(iso)?.[4] ?? "—";
}

const SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export function diaDaSemana(iso: string): string {
  const p = partes(iso);
  return p ? `${SEMANA[new Date(Date.UTC(+p[1], +p[2] - 1, +p[3])).getUTCDay()]} · ${p[3]}/${p[2]}` : iso;
}

// A situação vem pronta do back; aqui só se escolhe o tom.
export function tomDaSituacao(situacao: Situacao | string): StatusBadgeTone {
  if (situacao === "EM_DIA") return "success";
  if (situacao === "VENCIDA" || situacao === "INATIVO") return "danger";
  if (situacao === "VENCENDO" || situacao === "AGUARDANDO_PRIMEIRO_PAGAMENTO" || situacao === "REATIVACAO_LIBERADA") return "warn";
  return "neutral";
}
