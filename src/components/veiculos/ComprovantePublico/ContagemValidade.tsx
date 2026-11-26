"use client";

import { estadoDoCodigo, formatarContagem } from "./pagamentoPix";
import { SoLeitor, Validade } from "./PagamentoPix.styles";

export interface ContagemValidadeProps {
  // Segundos até o código deixar de valer; `null` quando a validade não é conhecida.
  segundos: number | null;
}

function textoDoAnuncio(segundos: number | null): string {
  if (segundos === null || segundos <= 0) {
    return "Código expirado.";
  }
  const minutos = Math.ceil(segundos / 60);
  return `Código vale por mais ${minutos} ${minutos === 1 ? "minuto" : "minutos"}.`;
}

// A contagem visual muda a cada segundo; o anúncio para leitores de tela só muda quando o minuto muda.
export function ContagemValidade({ segundos }: ContagemValidadeProps) {
  const estado = estadoDoCodigo(segundos);

  return (
    <Validade $estado={estado}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
      {estado === "expirado" ? (
        <span>Código expirado</span>
      ) : (
        <span aria-hidden="true">
          Código vale por <span className="tempo">{formatarContagem(segundos ?? 0)}</span>
        </span>
      )}
      <SoLeitor role="status">{textoDoAnuncio(segundos)}</SoLeitor>
    </Validade>
  );
}
