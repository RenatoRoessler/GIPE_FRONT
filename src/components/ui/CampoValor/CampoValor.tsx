"use client";

import { InputHTMLAttributes, ReactNode, useId } from "react";
import { useTecladoCampo } from "@/components/teclado/useTecladoCampo";
import { ErrorText, Field, Label } from "@/components/ui/Input/Input.styles";
import { maskMoney } from "@/lib/money";
import { TECLADO_DECIMAL } from "@/lib/teclado/tipos";
import { BotaoPasso, Box, Linha, Prefixo, ValorInput } from "./CampoValor.styles";

export interface CampoValorProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type" | "inputMode"> {
  label: string;
  // Texto do campo, sem o "R$" (o prefixo é visual): "1.234,5". Vazio vale "não informado".
  value: string;
  onChange: (valor: string) => void;
  error?: string;
  // Faixa informativa abaixo do campo (ex.: o valor esperado); fica ligada ao campo para leitores de tela.
  esperado?: ReactNode;
  // Com isto, aparecem os botões − e + ao lado do campo (que continua digitável). Quem usa decide o valor seguinte.
  passo?: {
    onDiminuir: () => void;
    onAumentar: () => void;
    diminuirDesabilitado?: boolean;
    aumentarDesabilitado?: boolean;
  };
}

// "1234,5" vira "1.234,5": a máscara de moeda sem o "R$", que o campo mostra à parte.
export function mascararValor(texto: string): string {
  return maskMoney(texto).replace(/^R\$ ?/, "");
}

// Campo de valor em reais: número grande com prefixo "R$", máscara de moeda e teclado numérico próprio no celular.
export function CampoValor({ label, value, onChange, error, esperado, passo, id, disabled, placeholder = "0,00", ...props }: CampoValorProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const tecladoProps = useTecladoCampo(TECLADO_DECIMAL, props);
  const describedBy = [error ? `${inputId}-error` : null, esperado ? `${inputId}-esperado` : null].filter(Boolean).join(" ");

  const campo = (
    <Box $hasError={Boolean(error)} $disabled={Boolean(disabled)}>
      <Prefixo aria-hidden="true">R$</Prefixo>
      <ValorInput
        id={inputId}
        inputMode="decimal"
        autoComplete="off"
        placeholder={placeholder}
        value={value}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy || undefined}
        {...props}
        {...tecladoProps}
        onChange={(event) => onChange(mascararValor(event.target.value))}
      />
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
      {esperado && <div id={`${inputId}-esperado`}>{esperado}</div>}
    </Field>
  );
}
