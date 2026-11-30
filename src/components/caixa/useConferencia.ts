"use client";

import { useState } from "react";
import { conferenciaSchema, type ConferenciaFormValues } from "@/lib/schemas/caixa";
import type { Conferencia } from "@/types/caixa";
import { conferenciaPorGrupo, valorFundoEnvio, valorOuZero } from "./conferenciaAgrupada";

export type ConferenciaCampo = "fundoCaixa" | "dinheiro" | "maquininha";
export type ConferenciaErrors = Partial<Record<ConferenciaCampo, string>>;

// O que a API recebe na passagem de turno e no fechamento.
export type ConferenciaPayload = { conferencias: Conferencia[]; valorFundoCaixa: number | null; observacao?: string };

// Estado e validação da conferência do turno (passagem e fechamento): fundo, dinheiro e maquininha.
export function useConferencia() {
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
    }
    setErrors(next);
    if (!result.success) {
      return null;
    }
    const { data } = result;
    return {
      conferencias: conferenciaPorGrupo({ dinheiro: valorOuZero(data.dinheiro), maquininha: valorOuZero(data.maquininha) }),
      valorFundoCaixa: valorFundoEnvio(data.fundoCaixa),
      observacao: data.observacao || undefined,
    };
  }

  return { values, errors, setField, validate };
}
