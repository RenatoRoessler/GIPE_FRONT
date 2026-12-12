"use client";

import { formatBRL } from "@/lib/money";
import { Confirmada, Selo } from "./GorjetaRecibo.styles";

export interface GorjetaConfirmadaProps {
  operador: string;
  valor: number | null;
}

// Gorjeta já paga: só o agradecimento, sem nova escolha. A região é anunciada quando aparece.
export function GorjetaConfirmada({ operador, valor }: GorjetaConfirmadaProps) {
  return (
    <Confirmada role="status" aria-label="Gorjeta enviada">
      <Selo aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </Selo>
      <p>
        <strong>Gorjeta {valor !== null ? `de ${formatBRL(valor)} ` : ""}enviada ao {operador}.</strong> Obrigado!
      </p>
    </Confirmada>
  );
}
