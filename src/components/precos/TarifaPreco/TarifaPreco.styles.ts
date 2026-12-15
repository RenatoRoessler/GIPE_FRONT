"use client";

import styled from "styled-components";

export const Indicadores = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: ${({ theme }) => theme.space[2]}px;
`;

export const Indicador = styled.div`
  padding: ${({ theme }) => theme.space[2]}px ${({ theme }) => theme.space[3]}px;
  border-radius: ${({ theme }) => theme.radii.md};
  background-color: ${({ theme }) => theme.colors.surface};
  box-shadow: inset 0 0 0 1px ${({ theme }) => theme.colors.border};
  font-size: ${({ theme }) => theme.fontSizes.xs};
  color: ${({ theme }) => theme.colors.textMuted};

  b {
    display: block;
    color: ${({ theme }) => theme.colors.text};
    font-size: ${({ theme }) => theme.fontSizes.md};
  }
`;

export const Categorias = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.space[1]}px;

  span {
    padding: 4px ${({ theme }) => theme.space[2]}px;
    border-radius: ${({ theme }) => theme.radii.full};
    box-shadow: inset 0 0 0 1px ${({ theme }) => theme.colors.borderStrong};
    font-size: ${({ theme }) => theme.fontSizes.xs};
    font-weight: ${({ theme }) => theme.fontWeights.semibold};
  }
`;

// Caixa com a borda de destaque: é o que a tabela cobra, o primeiro que o usuário procura.
export const Caixa = styled.div`
  padding: ${({ theme }) => theme.space[1]}px ${({ theme }) => theme.space[3]}px ${({ theme }) => theme.space[2]}px;
  border-radius: ${({ theme }) => theme.radii.xl};
  box-shadow: inset 0 0 0 1.5px ${({ theme }) => theme.colors.accent};
  background-color: ${({ theme }) => theme.colors.surface};
`;

const colunas = ($colunas: 2 | 3) => ($colunas === 3 ? "minmax(0, 1fr) 84px 84px" : "minmax(0, 1fr) auto");

export const Cabecalho = styled.div<{ $colunas: 2 | 3 }>`
  display: grid;
  grid-template-columns: ${({ $colunas }) => colunas($colunas)};
  gap: ${({ theme }) => theme.space[2]}px;
  padding: ${({ theme }) => theme.space[2]}px 0 ${({ theme }) => theme.space[1]}px;
  font-size: ${({ theme }) => theme.fontSizes.xs};
  color: ${({ theme }) => theme.colors.textMuted};

  span:not(:first-child) {
    text-align: right;
  }
`;

export const Linha = styled.div<{ $colunas: 2 | 3 }>`
  display: grid;
  grid-template-columns: ${({ $colunas }) => colunas($colunas)};
  align-items: center;
  gap: ${({ theme }) => theme.space[2]}px;
  padding: ${({ theme }) => theme.space[3]}px 0;
  border-bottom: 1px dashed ${({ theme }) => theme.colors.border};

  &:last-child {
    border-bottom: 0;
  }

  b {
    font-family: ${({ theme }) => theme.fontFamilies.mono};
    font-variant-numeric: tabular-nums;
    text-align: right;
  }
`;

export const Riscado = styled.s`
  color: ${({ theme }) => theme.colors.textMuted};
  font-family: ${({ theme }) => theme.fontFamilies.mono};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  text-align: right;
`;

export const Aviso = styled.p`
  margin: ${({ theme }) => theme.space[3]}px 0;
  color: ${({ theme }) => theme.colors.textMuted};
`;

export const Rodape = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.fontSizes.sm};

  b {
    color: ${({ theme }) => theme.colors.text};
  }
`;
