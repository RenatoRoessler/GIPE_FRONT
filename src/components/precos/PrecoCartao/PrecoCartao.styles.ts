"use client";

import styled from "styled-components";
import type { FiltroTipo } from "../filtros";
import { corDoTipo } from "../tipoRegra";

// Grade: nome e valor na primeira linha; tipo, dias e situação na segunda; categorias na última.
export const Cartao = styled.button<{ $tipo: FiltroTipo }>`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto 14px;
  grid-template-areas:
    "nome preco seta"
    "tipo preco seta"
    "dias situacao seta"
    "cats cats cats";
  align-items: center;
  gap: ${({ theme }) => theme.space[2]}px ${({ theme }) => theme.space[2]}px;
  width: 100%;
  padding: ${({ theme }) => theme.space[3]}px;
  border: 0;
  border-left: 4px solid ${({ theme, $tipo }) => corDoTipo(theme, $tipo)};
  border-radius: ${({ theme }) => theme.radii.lg};
  box-shadow: inset 0 0 0 1px ${({ theme }) => theme.colors.border};
  background-color: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.text};
  font-family: inherit;
  text-align: left;
  cursor: pointer;

  &:hover {
    background-color: ${({ theme }) => theme.colors.surfaceMuted};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.focus};
    outline-offset: 2px;
  }
`;

export const Nome = styled.span`
  grid-area: nome;
  font-size: ${({ theme }) => theme.fontSizes.md};
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  overflow-wrap: anywhere;
`;

export const Tipo = styled.span<{ $tipo: FiltroTipo }>`
  grid-area: tipo;
  justify-self: start;
  padding: 2px ${({ theme }) => theme.space[2]}px;
  border-radius: ${({ theme }) => theme.radii.sm};
  box-shadow: inset 0 0 0 1px ${({ theme, $tipo }) => corDoTipo(theme, $tipo)};
  font-size: ${({ theme }) => theme.fontSizes.xs};
  font-weight: ${({ theme }) => theme.fontWeights.extrabold};
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.colors.text};
`;

export const Preco = styled.span`
  grid-area: preco;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  text-align: right;
  font-variant-numeric: tabular-nums;
`;

export const PrecoDestaque = styled.b`
  font-family: ${({ theme }) => theme.fontFamilies.mono};
  font-size: ${({ theme }) => theme.fontSizes.md};
`;

export const PrecoDetalhe = styled.span`
  font-size: ${({ theme }) => theme.fontSizes.xs};
  color: ${({ theme }) => theme.colors.textMuted};
`;

export const Chevron = styled.span`
  grid-area: seta;
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: 22px;
  line-height: 1;
`;

export const Situacao = styled.span`
  grid-area: situacao;
  justify-self: end;
`;

export const Categorias = styled.span`
  grid-area: cats;
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.space[1]}px;
  padding-top: ${({ theme }) => theme.space[2]}px;
  border-top: 1px solid ${({ theme }) => theme.colors.border};

  span {
    padding: 2px ${({ theme }) => theme.space[2]}px;
    border-radius: ${({ theme }) => theme.radii.sm};
    background-color: ${({ theme }) => theme.colors.surfaceMuted};
    font-size: ${({ theme }) => theme.fontSizes.xs};
    font-weight: ${({ theme }) => theme.fontWeights.semibold};
  }
`;
