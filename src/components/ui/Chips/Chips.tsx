"use client";

import { Chip, Grupo } from "./Chips.styles";

export interface ChipOption<T extends string = string> {
  id: T;
  label: string;
}

export interface ChipsProps<T extends string = string> {
  options: ChipOption<T>[];
  value: T;
  onChange: (id: T) => void;
  "aria-label": string;
  disabled?: boolean;
}

// Filtro de escolha única: cada opção é um botão com `aria-pressed`.
export function Chips<T extends string = string>({ options, value, onChange, "aria-label": ariaLabel, disabled = false }: ChipsProps<T>) {
  return (
    <Grupo role="group" aria-label={ariaLabel}>
      {options.map((option) => (
        <Chip key={option.id} type="button" $ativo={option.id === value} aria-pressed={option.id === value} disabled={disabled} onClick={() => onChange(option.id)}>
          {option.label}
        </Chip>
      ))}
    </Grupo>
  );
}
