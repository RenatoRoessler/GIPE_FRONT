"use client";

import { ReactNode, useId } from "react";
import {
  Badge,
  CardAside,
  CardBody,
  CardDetail,
  CardLabel,
  ErrorText,
  Fieldset,
  IconSlot,
  Legend,
  Mark,
  Options,
  RadioInput,
  Sublabel,
  Tile,
} from "./OptionGroup.styles";

export interface OptionGroupOption {
  value: string;
  label: string;
  // Ícone decorativo (o rótulo continua sendo o nome acessível); com ícone o tile fica em coluna.
  icon?: ReactNode;
  // Só na variante "tile": segunda linha do tile (ex.: o valor sob o nome do período). Com ela o tile fica em coluna, sem a marca do rádio.
  sublabel?: string;
  // Só na variante "card": valor em destaque, conteúdo abaixo do nome e selo de texto sobre a borda.
  aside?: ReactNode;
  detail?: ReactNode;
  badge?: string;
  // Opção visível mas não escolhível (ex.: recurso "em breve").
  disabled?: boolean;
  // Nome acessível completo da opção. Substitui o texto do cartão para leitores de tela, então deve repetir tudo o que ele mostra.
  ariaLabel?: string;
}

export interface OptionGroupProps {
  legend: string;
  options: OptionGroupOption[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
  // Fixa o número de colunas em qualquer largura (por padrão, 2 ou 3 conforme o ícone e a tela).
  columns?: number;
  // Colunas abaixo de `md`, quando os rótulos não cabem em `columns` numa tela estreita (de `md` em diante vale `columns`).
  mobileColumns?: number;
  // "card" mostra cada opção como um cartão com mais conteúdo; "inline" só o rádio e o texto, sem caixa; o padrão são tiles de uma linha.
  variant?: "tile" | "card" | "inline";
  // Celular: mantém o ícone, mas com fonte, ícone e altura menores, para caberem mais opções na tela.
  compact?: boolean;
}

// Escolha única em tiles; usa radios nativos, então setas, foco e leitor de tela vêm do navegador.
export function OptionGroup({
  legend,
  options,
  value,
  onChange,
  disabled = false,
  error,
  columns,
  mobileColumns,
  variant = "tile",
  compact = false,
}: OptionGroupProps) {
  const name = useId();
  const card = variant === "card";
  const inline = variant === "inline";

  return (
    <Fieldset disabled={disabled} aria-invalid={Boolean(error)}>
      <Legend>{legend}</Legend>
      <Options $withIcon={!card && options.some((option) => Boolean(option.icon) || Boolean(option.sublabel))} $columns={columns} $mobileColumns={mobileColumns} $card={card} $inline={inline}>
        {options.map((option) => {
          const checked = option.value === value;
          const withIcon = !card && !inline && Boolean(option.icon);
          const withSublabel = !card && !inline && Boolean(option.sublabel);
          return (
            <Tile
              key={option.value}
              $checked={checked}
              $disabled={disabled || Boolean(option.disabled)}
              $hasError={Boolean(error)}
              $withIcon={withIcon || withSublabel}
              $withSublabel={withSublabel}
              $card={card}
              $inline={inline}
              $highlight={card && Boolean(option.badge)}
              $compact={compact}
            >
              <RadioInput
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                disabled={option.disabled}
                aria-label={option.ariaLabel}
                onChange={() => onChange(option.value)}
              />
              <Mark $checked={checked} $withIcon={withIcon || withSublabel} $card={card} aria-hidden="true" />
              {card ? (
                <>
                  {option.badge && <Badge>{option.badge}</Badge>}
                  <CardBody>
                    <CardLabel>{option.label}</CardLabel>
                    {option.aside && <CardAside>{option.aside}</CardAside>}
                    {option.detail && <CardDetail>{option.detail}</CardDetail>}
                  </CardBody>
                </>
              ) : (
                <>
                  {option.icon && <IconSlot aria-hidden="true">{option.icon}</IconSlot>}
                  {option.label}
                  {withSublabel && <Sublabel>{option.sublabel}</Sublabel>}
                </>
              )}
            </Tile>
          );
        })}
      </Options>
      {error && <ErrorText role="alert">{error}</ErrorText>}
    </Fieldset>
  );
}
