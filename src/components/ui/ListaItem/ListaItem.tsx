"use client";

import type { ReactNode } from "react";
import { Conteudo, ItemButton, ItemLink, Seta } from "./ListaItem.styles";

interface ListaItemBaseProps {
  children: ReactNode;
  // Nome lido pelo leitor de tela quando o conteúdo visual não basta.
  "aria-label"?: string;
  // Estado de um item que abre mais conteúdo (disclosure).
  "aria-expanded"?: boolean;
  // Id do conteúdo que o item abre (só enquanto ele existe).
  "aria-controls"?: string;
  // Troca a seta padrão (ex.: indicador de expandir).
  indicador?: ReactNode;
}

export type ListaItemProps =
  | (ListaItemBaseProps & { href: string; onClick?: never })
  | (ListaItemBaseProps & { onClick: () => void; href?: never });

function SetaIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

// Linha ou cartão inteiro tocável: link quando leva a outra tela, botão quando age na própria tela.
export function ListaItem({ children, href, onClick, indicador, "aria-label": ariaLabel, "aria-expanded": ariaExpanded, "aria-controls": ariaControls }: ListaItemProps) {
  const miolo = (
    <>
      <Conteudo>{children}</Conteudo>
      <Seta aria-hidden="true">{indicador ?? <SetaIcon />}</Seta>
    </>
  );

  if (href !== undefined) {
    return (
      <ItemLink href={href} aria-label={ariaLabel}>
        {miolo}
      </ItemLink>
    );
  }

  return (
    <ItemButton type="button" onClick={onClick} aria-label={ariaLabel} aria-expanded={ariaExpanded} aria-controls={ariaControls}>
      {miolo}
    </ItemButton>
  );
}
