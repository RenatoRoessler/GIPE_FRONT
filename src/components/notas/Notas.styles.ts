"use client";

import styled from "styled-components";
import { StatusBadge } from "@/components/ui/StatusBadge";

export const Conteudo = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[3]}px;
`;

// Total em destaque e, ao lado, quantas notas e a ordem; é anunciado quando muda.
export const Resumo = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: ${({ theme }) => theme.space[1]}px ${({ theme }) => theme.space[3]}px;

  strong {
    font-size: ${({ theme }) => theme.fontSizes.xl};
    font-weight: ${({ theme }) => theme.fontWeights.extrabold};
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.02em;
  }

  span {
    color: ${({ theme }) => theme.colors.textMuted};
    font-size: ${({ theme }) => theme.fontSizes.sm};
  }
`;

export const Filtros = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[3]}px;
`;

// Grade que preenche a largura: uma coluna no celular, mais colunas conforme cabem.
export const Grade = styled.div<{ $refreshing?: boolean }>`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr));
  gap: ${({ theme }) => theme.space[3]}px;
  opacity: ${({ $refreshing }) => ($refreshing ? 0.6 : 1)};
  transition: opacity 0.15s ease;
`;

export const Dica = styled.p`
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.fontSizes.sm};
`;

// Contagem na aba: pílula discreta ao lado do rótulo.
export const ContagemAba = styled(StatusBadge)`
  margin-left: ${({ theme }) => theme.space[2]}px;
`;
