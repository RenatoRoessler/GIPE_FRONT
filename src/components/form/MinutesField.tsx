"use client";

import { CampoMinutos } from "@/components/ui/CampoMinutos";
import { Text } from "@/components/ui/Text";
import { useFieldContext } from "./context";

export type MinutesFieldProps = {
  label: string;
  disabled?: boolean;
  min?: number;
  max: number;
  // Quantos minutos os botões − e + andam por vez; sem isto não há botões e o campo só se digita.
  passo?: number;
  // Escreve o tempo por extenso abaixo do campo (ex.: 90 vira "1 h 30 min"); sem isto, nada aparece.
  porExtenso?: (minutos: number) => string;
};

// Liga o CampoMinutos a um campo de texto do formulário (inteiro em minutos, como "90"). Digitar acima do máximo
// vale o máximo.
export function MinutesField({ label, disabled, min = 0, max, passo, porExtenso }: MinutesFieldProps) {
  const field = useFieldContext<string>();
  const error = field.state.meta.isTouched ? field.state.meta.errors[0] : undefined;
  const vazio = field.state.value.trim() === "";
  const atual = vazio ? Number.NaN : Number(field.state.value);

  function andar(delta: number) {
    // Vazio: o primeiro toque leva ao mínimo.
    const proximo = vazio ? min : Math.min(max, Math.max(min, atual + delta));
    field.handleChange(String(proximo));
    field.handleBlur();
  }

  return (
    <CampoMinutos
      label={label}
      name={field.name}
      value={field.state.value}
      onChange={(texto) => field.handleChange(texto !== "" && Number(texto) > max ? String(max) : texto)}
      onBlur={field.handleBlur}
      error={typeof error === "string" ? error : error?.message}
      disabled={disabled}
      maxLength={String(max).length}
      equivalencia={porExtenso && !vazio && Number.isFinite(atual) ? <Text variant="muted">= {porExtenso(atual)}</Text> : undefined}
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
