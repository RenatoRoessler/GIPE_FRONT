"use client";

import styled from "styled-components";

export const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[3]}px;

  p[role="note"] {
    margin: 0;
    color: ${({ theme }) => theme.colors.textMuted};
    font-size: ${({ theme }) => theme.fontSizes.sm};
  }
`;

// Dois campos lado a lado a partir de `sm`; no celular, um embaixo do outro.
export const FieldRow = styled.div`
  display: grid;
  grid-template-columns: 1fr;
  gap: ${({ theme }) => theme.space[3]}px;

  @media (min-width: ${({ theme }) => theme.breakpoints.sm}) {
    grid-template-columns: 1fr 1fr;
  }
`;

// Bloco do "pelo caixa": o interruptor, o motivo de estar desligado e o aviso do que acontece.
export const PeloCaixa = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[2]}px;
`;

export const Aviso = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: ${({ theme }) => theme.space[2]}px;
`;

// O valor é o dado principal: campo maior e em negrito, em largura inteira.
export const ValorDestaque = styled.div`
  input {
    min-height: 56px;
    font-size: ${({ theme }) => theme.fontSizes.lg};
    font-weight: ${({ theme }) => theme.fontWeights.bold};
    font-variant-numeric: tabular-nums;
  }
`;

// Campos secundários dentro de "Mais detalhes".
export const Detalhes = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[3]}px;
`;

// Por que o interruptor está desabilitado: em texto de leitura (não esmaecido) e com ícone, junto do controle.
export const Motivo = styled.div`
  display: flex;
  align-items: flex-start;
  gap: ${({ theme }) => theme.space[2]}px;
  color: ${({ theme }) => theme.colors.text};
  font-size: ${({ theme }) => theme.fontSizes.sm};

  svg {
    flex: none;
    width: 16px;
    height: 16px;
    margin-top: 2px;
    color: ${({ theme }) => theme.colors.info};
  }
`;
