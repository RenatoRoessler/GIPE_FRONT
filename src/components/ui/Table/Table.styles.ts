"use client";

import styled from "styled-components";

// Até onde a tabela vira cartões: `sm` (480px, o padrão) ou `md` (767px), para as listas largas, que no tablet em retrato
// só rolariam para o lado.
export type TableCorte = "sm" | "md";

const abaixoDoCorte = ({ theme, $corte }: { theme: { breakpoints: { sm: string; md: string } }; $corte: TableCorte }) =>
  `@media (max-width: ${$corte === "md" ? `${parseInt(theme.breakpoints.md, 10) - 1}px` : theme.breakpoints.sm})`;

export const StyledTable = styled.table<{ $corte: TableCorte }>`
  width: 100%;
  border-collapse: collapse;
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.text};

  ${abaixoDoCorte} {
    display: block;
  }
`;

export const StyledTableHead = styled.thead<{ $corte: TableCorte }>`
  background-color: ${({ theme }) => theme.colors.surface};

  ${abaixoDoCorte} {
    /* Em cartões os rótulos vêm de data-label; o cabeçalho sai da tela mas segue para leitores de tela. */
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
`;

export const StyledTableBody = styled.tbody<{ $corte: TableCorte }>`
  ${abaixoDoCorte} {
    display: block;
  }
`;

export const StyledTableRow = styled.tr<{ $clickable: boolean; $selected?: boolean; $corte: TableCorte }>`
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  cursor: ${({ $clickable }) => ($clickable ? "pointer" : "default")};
  background-color: ${({ $selected, theme }) => ($selected ? theme.colors.primarySoft : "transparent")};
  box-shadow: ${({ $selected, theme }) => ($selected ? `inset 3px 0 0 ${theme.colors.accent}` : "none")};

  &:hover {
    background-color: ${({ $clickable, theme }) => ($clickable ? theme.colors.primarySoft : "transparent")};
  }

  ${abaixoDoCorte} {
    display: block;
    padding: ${({ theme }) => theme.space[3]}px 0;
  }
`;

export const StyledTableCell = styled.td<{ $align: "left" | "right"; $numeric: boolean; $corte: TableCorte }>`
  padding: ${({ theme }) => theme.space[3]}px;
  text-align: ${({ $align }) => $align};
  vertical-align: middle;
  font-variant-numeric: ${({ $numeric }) => ($numeric ? "tabular-nums" : "normal")};

  &[data-head="true"] {
    font-size: ${({ theme }) => theme.fontSizes.xs};
    font-weight: ${({ theme }) => theme.fontWeights.bold};
    color: ${({ theme }) => theme.colors.textMuted};
    text-transform: uppercase;
    letter-spacing: 0.04em;
    white-space: nowrap;
  }

  ${abaixoDoCorte} {
    display: flex;
    justify-content: space-between;
    gap: ${({ theme }) => theme.space[3]}px;
    padding: ${({ theme }) => theme.space[1]}px 0;
    text-align: right;

    &::before {
      content: attr(data-label);
      font-weight: ${({ theme }) => theme.fontWeights.medium};
      color: ${({ theme }) => theme.colors.textMuted};
      text-align: left;
    }
  }
`;
