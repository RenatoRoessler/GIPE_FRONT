"use client";

import { useId, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { ErrorText, Field, HintText, Label } from "@/components/ui/Input/Input.styles";
import { InputEscondido, Linha, Nome } from "./ArquivoCampo.styles";

export interface ArquivoCampoProps {
  label: string;
  value: File | null;
  onChange: (arquivo: File | null) => void;
  // Tipos aceitos pelo seletor (ex.: "application/pdf").
  accept?: string;
  hint?: string;
  error?: string;
  disabled?: boolean;
}

function tamanho(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

// Escolha de um arquivo: mostra o nome e o tamanho, permite trocar e remover. A validação do tipo e do tamanho é de quem usa.
export function ArquivoCampo({ label, value, onChange, accept, hint, error, disabled = false }: ArquivoCampoProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const descricao = [error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean).join(" ");

  return (
    <Field>
      <Label as="span" id={`${id}-label`}>
        {label}
      </Label>
      <InputEscondido
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          onChange(event.target.files?.[0] ?? null);
          // Permite escolher o mesmo arquivo de novo depois de remover.
          event.target.value = "";
        }}
      />
      <Linha role="group" aria-labelledby={`${id}-label`} aria-describedby={descricao || undefined}>
        <Button type="button" variant="secondary" size="sm" disabled={disabled} onClick={() => inputRef.current?.click()}>
          {value ? "Trocar arquivo" : "Escolher arquivo"}
        </Button>
        {value && (
          <>
            <Nome>
              {value.name}
              <small>{tamanho(value.size)}</small>
            </Nome>
            <Button type="button" variant="secondary" size="sm" disabled={disabled} onClick={() => onChange(null)} aria-label={`Remover ${value.name}`}>
              Remover
            </Button>
          </>
        )}
      </Linha>
      {hint && !error && <HintText id={`${id}-hint`} $tone="muted">{hint}</HintText>}
      {error && <ErrorText id={`${id}-error`}>{error}</ErrorText>}
    </Field>
  );
}
