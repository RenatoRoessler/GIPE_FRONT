"use client";

import { InputHTMLAttributes, ReactNode, useId } from "react";
import { useTecladoCampo } from "@/components/teclado/useTecladoCampo";
import { BotaoPasso, Box, Linha, Prefixo, ValorInput } from "@/components/ui/CampoValor/CampoValor.styles";
import { ErrorText, Field, Label } from "@/components/ui/Input/Input.styles";
import { TECLADO_INTEIRO } from "@/lib/teclado/tipos";

export interface CampoMinutosProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type" | "inputMode"> {
  label: string;
  // Só dígitos ("90"). Vazio vale "não informado".
  value: string;
  onChange: (valor: string) => void;
  error?: string;
  // Texto abaixo do campo, ligado a ele para leitores de tela (ex.: "= 1 h 30 min").
  equivalencia?: ReactNode;
  // Botões − e + ao lado do campo, que continua digitável. Quem usa decide o valor seguinte.
  passo?: {
    onDiminuir: () => void;
    onAumentar: () => void;
    diminuirDesabilitado?: boolean;
    aumentarDesabilitado?: boolean;
  };
}

// Só dígitos: "9a0" vira "90"; zeros à esquerda saem ("007" vira "7").
export function mascararMinutos(texto: string): string {
  return texto.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
}

// Campo de minutos inteiros: número grande com a unidade "min", teclado numérico próprio no celular e, se pedido, − e +.
export function CampoMinutos({ label, value, onChange, error, equivalencia, passo, id, disabled, placeholder = "0", ...props }: CampoMinutosProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const tecladoProps = useTecladoCampo(TECLADO_INTEIRO, props);
  const describedBy = [error ? `${inputId}-error` : null, equivalencia ? `${inputId}-equivalencia` : null].filter(Boolean).join(" ");

  const campo = (
    <Box $hasError={Boolean(error)} $disabled={Boolean(disabled)}>
      <ValorInput
        id={inputId}
        inputMode="numeric"
        autoComplete="off"
        placeholder={placeholder}
        value={value}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy || undefined}
        {...props}
        {...tecladoProps}
        onChange={(event) => onChange(mascararMinutos(event.target.value))}
      />
      <Prefixo aria-hidden="true">min</Prefixo>
    </Box>
  );

  return (
    <Field>
      <Label htmlFor={inputId}>{label}</Label>
      {passo ? (
        <Linha>
          <BotaoPasso type="button" aria-label={`Diminuir ${label.toLowerCase()}`} disabled={disabled || passo.diminuirDesabilitado} onClick={passo.onDiminuir}>
            −
          </BotaoPasso>
          {campo}
          <BotaoPasso type="button" aria-label={`Aumentar ${label.toLowerCase()}`} disabled={disabled || passo.aumentarDesabilitado} onClick={passo.onAumentar}>
            +
          </BotaoPasso>
        </Linha>
      ) : (
        campo
      )}
      {error && <ErrorText id={`${inputId}-error`}>{error}</ErrorText>}
      {equivalencia && <div id={`${inputId}-equivalencia`}>{equivalencia}</div>}
    </Field>
  );
}
