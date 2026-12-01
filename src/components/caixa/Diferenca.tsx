"use client";

import { StatusBadge } from "@/components/ui/StatusBadge";
import { DiferencaGroup } from "./Caixa.styles";
import { describeDiferenca } from "./format";

export interface DiferencaProps {
  value: number | null;
  // Texto quando não há diferença a dizer (caixa fechado sem conferência). Sem ele, aparece um traço.
  semConferencia?: string;
}

// O estado é dito em texto (Sobra/Falta/Sem diferença); a cor apenas reforça.
export function Diferenca({ value, semConferencia }: DiferencaProps) {
  const info = describeDiferenca(value);
  if (!info) {
    return <>{semConferencia ?? "—"}</>;
  }
  return (
    <DiferencaGroup>
      <StatusBadge tone={info.tone}>{info.label}</StatusBadge>
      {value !== 0 && info.value}
    </DiferencaGroup>
  );
}
