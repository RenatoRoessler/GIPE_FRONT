"use client";

import { CampoValor, mascararValor } from "@/components/ui/CampoValor";
import { parseMoney } from "@/lib/money";
import { useFieldContext } from "./context";

export type MoneyFieldProps = {
  label: string;
  disabled?: boolean;
  // Tamanho máximo do texto digitado, com pontos e vírgula ("9.999,99" tem 8).
  maxLength?: number;
  // Com `passo`, o campo ganha os botões − e + (que andam esse tanto em reais) e continua digitável, entre `min` e `max`.
  passo?: number;
  min?: number;
  max?: number;
};

function paraTexto(valor: number): string {
  return mascararValor(valor.toFixed(2).replace(".", ","));
}

// Liga o CampoValor (R$, máscara e teclado numérico) a um campo de texto do formulário. O texto fica no formato que o
// resto do cadastro lê: "1.234,5" (mesmo que `parseMoney`).
export function MoneyField({ label, disabled, maxLength, passo, min = 0, max = Number.POSITIVE_INFINITY }: MoneyFieldProps) {
  const field = useFieldContext<string>();
  const error = field.state.meta.isTouched ? field.state.meta.errors[0] : undefined;
  const atual = parseMoney(field.state.value);
  const vazio = Number.isNaN(atual);

  function andar(delta: number) {
    // Vazio ou inválido: o primeiro toque leva ao mínimo.
    const proximo = vazio ? min : Math.min(max, Math.max(min, Math.round((atual + delta) * 100) / 100));
    field.handleChange(paraTexto(proximo));
    field.handleBlur();
  }

  return (
    <CampoValor
      label={label}
      name={field.name}
      value={field.state.value}
      onChange={field.handleChange}
      onBlur={field.handleBlur}
      error={typeof error === "string" ? error : error?.message}
      disabled={disabled}
      maxLength={maxLength}
      passo={
        passo === undefined
          ? undefined
          : {
              onDiminuir: () => andar(-passo),
              onAumentar: () => andar(passo),
              diminuirDesabilitado: !vazio && atual <= min,
              aumentarDesabilitado: !vazio && atual >= max,
            }
      }
    />
  );
}
