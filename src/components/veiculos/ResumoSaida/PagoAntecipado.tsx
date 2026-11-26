"use client";

import { formatDateTime } from "@/components/caixa/format";
import { formatBRL } from "@/lib/money";
import { getFormaAntecipadaLabel } from "../saida";
import { PagoAntecipadoCard } from "./ResumoSaida.styles";

export interface PagoAntecipadoProps {
  valor: number;
  forma: number | null;
  // Quando o cliente pagou; sem ela a linha da data some.
  dataHora: string | null;
}

// A informação é dita em texto ("Pago antecipadamente"); o verde e o ícone só reforçam.
export function PagoAntecipado({ valor, forma, dataHora }: PagoAntecipadoProps) {
  return (
    <PagoAntecipadoCard role="group" aria-label="Pagamento antecipado">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
      <div className="texto">
        <span className="titulo">Pago antecipadamente</span>
        <span className="valor">
          {formatBRL(valor)} · {getFormaAntecipadaLabel(forma)}
        </span>
        {dataHora && <span className="data">{formatDateTime(dataHora)}</span>}
      </div>
    </PagoAntecipadoCard>
  );
}
