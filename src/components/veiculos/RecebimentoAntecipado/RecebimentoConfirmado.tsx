"use client";

import { Button } from "@/components/ui/Button";
import { formatBRL } from "@/lib/money";
import type { RecebimentoResumo } from "@/types/recebimentoAntecipado";
import { FORMAS_SAIDA } from "../saida";
import {
  Confirmado,
  ConfirmadoIcone,
  ConfirmadoLimite,
  ConfirmadoTitulo,
  ConfirmadoValor,
} from "./RecebimentoAntecipado.styles";

export interface RecebimentoConfirmadoProps {
  recebimento: RecebimentoResumo;
  onConcluir: () => void;
}

// Única ação: concluir. Não volta à cobrança, para não registrar o mesmo recebimento duas vezes.
export function RecebimentoConfirmado({ recebimento, onConcluir }: RecebimentoConfirmadoProps) {
  const forma = FORMAS_SAIDA.find((item) => item.value === recebimento.forma)?.label;
  return (
    <>
      <Confirmado role="status">
        <ConfirmadoIcone aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M8 12.5l3 3 5-6" />
          </svg>
        </ConfirmadoIcone>
        <ConfirmadoTitulo>Recebimento registrado</ConfirmadoTitulo>
        <ConfirmadoValor>{forma ? `${formatBRL(recebimento.valor)} · ${forma}` : formatBRL(recebimento.valor)}</ConfirmadoValor>
        <ConfirmadoLimite>{recebimento.limite}</ConfirmadoLimite>
      </Confirmado>
      <Button type="button" onClick={onConcluir}>
        Concluir
      </Button>
    </>
  );
}
