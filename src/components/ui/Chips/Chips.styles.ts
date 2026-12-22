"use client";

import styled from "styled-components";

export const Grupo = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.space[2]}px;
`;

// Filtro em pílula: o ativo inverte as cores (texto sobre fundo), sem depender só de cor para ser percebido (aria-pressed).
export const Chip = styled.button<{ $ativo: boolean }>`
  min-height: ${({ theme }) => theme.layout.touchTarget};
  padding: ${({ theme }) => theme.space[1]}px ${({ theme }) => theme.space[3]}px;
  border: 1px solid ${({ theme, $ativo }) => ($ativo ? theme.colors.text : theme.colors.borderStrong)};
  border-radius: ${({ theme }) => theme.radii.full};
  background-color: ${({ theme, $ativo }) => ($ativo ? theme.colors.text : "transparent")};
  color: ${({ theme, $ativo }) => ($ativo ? theme.colors.background : theme.colors.text)};
  font: inherit;
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease;

  &:hover:not(:disabled) {
    border-color: ${({ theme }) => theme.colors.text};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.focus};
    outline-offset: 2px;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
`;
