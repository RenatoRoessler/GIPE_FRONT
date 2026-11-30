"use client";

import { useState } from "react";
import { conferenciaSchema, type ConferenciaFormValues } from "@/lib/schemas/caixa";
import type { Conferencia, Turno } from "@/types/caixa";
import {
  conferenciaPorForma,
  formasMaquininha,
  temDinheiro,
  valorFundoEnvio,
  valorOuZero,
  type TipoConferencia,
} from "./conferenciaAgrupada";

export type ConferenciaCampo = "fundoCaixa" | "dinheiro" | "maquininha";
export type ConferenciaErrors = Partial<Record<ConferenciaCampo, string>>;

// O que a API recebe na passagem de turno e no fechamento.
export type ConferenciaPayload = { conferencias: Conferencia[]; valorFundoCaixa: number | null; observacao?: string };

const SEM_DINHEIRO = "Este turno não teve movimento em dinheiro";
const SEM_MAQUININHA = "Este turno não teve movimento em maquininha";

// Estado e validação da conferência do turno (passagem e fechamento): fundo, dinheiro e maquininha.
export function useConferencia(turno: Pick<Turno, "formasPagamento">, tipo: TipoConferencia) {
  const [values, setValues] = useState<ConferenciaFormValues>({ fundoCaixa: "", dinheiro: "", maquininha: "", observacao: "" });
  const [errors, setErrors] = useState<ConferenciaErrors>({});

  function setField(field: keyof ConferenciaFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  // Devolve o payload da API ou null (e preenche os erros por campo).
  function validate(): ConferenciaPayload | null {
    const result = conferenciaSchema.safeParse(values);
    const next: ConferenciaErrors = {};
    if (!result.success) {
      for (const issue of result.error.issues) {
        const field = issue.path[0];
        if (field === "fundoCaixa" || field === "dinheiro" || field === "maquininha") {
          next[field] ??= issue.message;
        }
      }
    } else {
      // Valor sem forma da API onde registrar: não dá para enviar.
      if (valorOuZero(result.data.dinheiro) > 0 && !temDinheiro(turno.formasPagamento)) {
        next.dinheiro = SEM_DINHEIRO;
      }
      if (valorOuZero(result.data.maquininha) > 0 && formasMaquininha(turno.formasPagamento).length === 0) {
        next.maquininha = SEM_MAQUININHA;
      }
    }
    setErrors(next);
    if (!result.success || Object.keys(next).length > 0) {
      return null;
    }
    const { data } = result;
    return {
      conferencias: conferenciaPorForma(turno.formasPagamento, { dinheiro: valorOuZero(data.dinheiro), maquininha: valorOuZero(data.maquininha) }),
      valorFundoCaixa: valorFundoEnvio(tipo, data.fundoCaixa, data.dinheiro),
      observacao: data.observacao || undefined,
    };
  }

  return { values, errors, setField, validate };
}
