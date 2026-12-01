"use client";

import styled from "styled-components";

export const Barra = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[3]}px;

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
  }
`;

// Filtrar: tipo e turno juntos.
export const Filtros = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[3]}px;
  min-width: 0;

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: flex-end;
  }
`;

// No celular os chips correm numa linha só, com rolagem horizontal, para não ocupar duas linhas.
export const GrupoTipo = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.space[2]}px;
  overflow-x: auto;
  padding-bottom: ${({ theme }) => theme.space[1]}px;

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    flex-wrap: wrap;
    overflow-x: visible;
    padding-bottom: 0;
  }
`;

export const Opcao = styled.button<{ $ativa: boolean }>`
  flex: none;
  min-height: ${({ theme }) => theme.layout.touchTarget};
  padding: 0 ${({ theme }) => theme.space[3]}px;
  border: 1px solid ${({ theme, $ativa }) => ($ativa ? theme.colors.accent : theme.colors.border)};
  border-radius: ${({ theme }) => theme.radii.full};
  background-color: ${({ theme, $ativa }) => ($ativa ? theme.colors.primarySoft : theme.colors.background)};
  color: ${({ theme, $ativa }) => ($ativa ? theme.colors.link : theme.colors.text)};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  white-space: nowrap;
  cursor: pointer;

  &:hover {
    border-color: ${({ theme }) => theme.colors.accent};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.focus};
    outline-offset: 2px;
  }
`;

export const Contagem = styled.span`
  margin-left: ${({ theme }) => theme.space[1]}px;
  color: ${({ theme }) => theme.colors.textMuted};
  font-variant-numeric: tabular-nums;
`;

// Exportar: separado de filtrar por uma divisória no desktop.
export const Exportar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${({ theme }) => theme.space[2]}px;

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    padding-left: ${({ theme }) => theme.space[3]}px;
    border-left: 1px solid ${({ theme }) => theme.colors.border};
  }
`;

export const AcoesNaFolha = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[2]}px;

  button {
    width: 100%;
  }
`;
