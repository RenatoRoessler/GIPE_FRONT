"use client";

import { ComponentPropsWithoutRef, createContext, ReactNode, useContext } from "react";
import {
  StyledTable,
  StyledTableBody,
  StyledTableCell,
  StyledTableHead,
  StyledTableRow,
  type TableCorte,
} from "./Table.styles";

// O ponto em que a tabela vira cartões vale para a tabela inteira: as linhas e as células o leem daqui.
const CorteContext = createContext<TableCorte>("sm");

export interface TableProps extends ComponentPropsWithoutRef<"table"> {
  // Até onde vira cartões: `sm` (480px, padrão) ou `md` (767px), para listas largas que no tablet só rolariam para o lado.
  cartoesAte?: TableCorte;
}

export function Table({ cartoesAte = "sm", ...props }: TableProps) {
  return (
    <CorteContext.Provider value={cartoesAte}>
      <StyledTable $corte={cartoesAte} {...props} />
    </CorteContext.Provider>
  );
}

export function TableHead(props: ComponentPropsWithoutRef<"thead">) {
  return <StyledTableHead $corte={useContext(CorteContext)} {...props} />;
}

export function TableBody(props: ComponentPropsWithoutRef<"tbody">) {
  return <StyledTableBody $corte={useContext(CorteContext)} {...props} />;
}

export interface TableRowProps extends ComponentPropsWithoutRef<"tr"> {
  clickable?: boolean;
  // Linha cujo detalhe está aberto ao lado da lista: marcada com fundo e barra, e `aria-current` para o leitor de tela.
  selected?: boolean;
}

export function TableRow({ clickable = false, selected = false, ...props }: TableRowProps) {
  return <StyledTableRow $clickable={clickable} $selected={selected} $corte={useContext(CorteContext)} aria-current={selected ? "true" : undefined} {...props} />;
}

export interface TableCellProps {
  children?: ReactNode;
  // Cabeçalho de coluna (<th scope="col">).
  head?: boolean;
  align?: "left" | "right";
  // Ativa algarismos tabulares (valores e contagens).
  numeric?: boolean;
  // Rótulo exibido no layout de cartão (mobile).
  "data-label"?: string;
  colSpan?: number;
}

export function TableCell({ head = false, align = "left", numeric = false, ...props }: TableCellProps) {
  return (
    <StyledTableCell
      as={head ? "th" : "td"}
      scope={head ? "col" : undefined}
      data-head={head}
      $align={align}
      $numeric={numeric}
      $corte={useContext(CorteContext)}
      {...props}
    />
  );
}
