"use client";

import styled from "styled-components";

export const Dias = styled.span`
  display: inline-flex;
  gap: 3px;
`;

export const Dia = styled.span<{ $ativo: boolean; $conflito: boolean }>`
  display: inline-grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: ${({ theme }) => theme.radii.sm};
  font-size: ${({ theme }) => theme.fontSizes.xs};
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  background-color: ${({ theme, $ativo, $conflito }) => ($conflito ? theme.colors.cautionSoft : $ativo ? theme.colors.primarySofter : theme.colors.surfaceMuted)};
  color: ${({ theme, $ativo, $conflito }) => ($conflito ? theme.colors.caution : $ativo ? theme.colors.accent : theme.colors.textMuted)};
  box-shadow: ${({ theme, $conflito }) => ($conflito ? `inset 0 0 0 1px ${theme.colors.caution}` : "none")};
`;
