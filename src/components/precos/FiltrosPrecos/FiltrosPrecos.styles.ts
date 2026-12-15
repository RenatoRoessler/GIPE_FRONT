"use client";

import styled from "styled-components";
import type { FiltroTipo } from "../filtros";
import { corDoTipo } from "../tipoRegra";

export const Chips = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.space[2]}px;
`;

export const Chip = styled.button<{ $ativo: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[2]}px;
  min-height: ${({ theme }) => theme.layout.touchTarget};
  padding: 0 ${({ theme }) => theme.space[3]}px;
  border: 0;
  border-radius: ${({ theme }) => theme.radii.full};
  box-shadow: inset 0 0 0 1px ${({ theme, $ativo }) => ($ativo ? theme.colors.text : theme.colors.borderStrong)};
  background-color: ${({ theme, $ativo }) => ($ativo ? theme.colors.text : "transparent")};
  color: ${({ theme, $ativo }) => ($ativo ? theme.colors.background : theme.colors.textMuted)};
  font-family: inherit;
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme, $ativo }) => ($ativo ? theme.fontWeights.bold : theme.fontWeights.medium)};
  white-space: nowrap;
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.focus};
    outline-offset: 2px;
  }
`;

export const Ponto = styled.i<{ $tipo: FiltroTipo }>`
  width: 8px;
  height: 8px;
  border-radius: ${({ theme }) => theme.radii.full};
  background-color: ${({ theme, $tipo }) => corDoTipo(theme, $tipo)};
`;

export const Situacoes = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.space[1]}px;
`;

export const SituacaoBotao = styled.button<{ $ativo: boolean }>`
  min-height: ${({ theme }) => theme.layout.touchTarget};
  padding: 0 ${({ theme }) => theme.space[2]}px;
  border: 0;
  border-radius: ${({ theme }) => theme.radii.md};
  background-color: ${({ theme, $ativo }) => ($ativo ? theme.colors.primarySoft : "transparent")};
  color: ${({ theme, $ativo }) => ($ativo ? theme.colors.text : theme.colors.textMuted)};
  font-family: inherit;
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme, $ativo }) => ($ativo ? theme.fontWeights.bold : theme.fontWeights.medium)};
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.focus};
    outline-offset: 2px;
  }
`;
