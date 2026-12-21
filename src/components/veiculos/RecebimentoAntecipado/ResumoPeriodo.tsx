"use client";

import { formatBRL } from "@/lib/money";
import type { FaixaAntecipado } from "@/types/recebimentoAntecipado";
import { rotuloLongoDoPeriodo, textoLimite } from "./recebimentoAntecipado";
import { Resumo, ResumoLimite, ResumoLinha, ResumoPeriodoTexto, ResumoValor } from "./RecebimentoAntecipado.styles";

export interface ResumoPeriodoProps {
  faixa: FaixaAntecipado;
}

// O que o operador lê em voz alta para o cliente: o período, o valor e até que horas ele pode sair.
export function ResumoPeriodo({ faixa }: ResumoPeriodoProps) {
  return (
    <Resumo aria-live="polite">
      <ResumoLinha>
        <ResumoPeriodoTexto>{rotuloLongoDoPeriodo(faixa)}</ResumoPeriodoTexto>
        <ResumoValor>{formatBRL(faixa.valor)}</ResumoValor>
      </ResumoLinha>
      <ResumoLimite>{textoLimite(faixa)}</ResumoLimite>
    </Resumo>
  );
}
