"use client";

import { Skeleton } from "@/components/ui/Skeleton";
import { Area, Oculto } from "./CarregandoTela.styles";

// Mostrada enquanto o Next resolve a próxima tela da área logada.
export function CarregandoTela() {
  return (
    <Area role="status">
      <Oculto>Carregando…</Oculto>
      <Skeleton width="40%" height="28px" />
      <Skeleton height="96px" />
      <Skeleton height="96px" />
    </Area>
  );
}
