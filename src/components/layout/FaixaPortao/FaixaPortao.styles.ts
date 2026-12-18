"use client";

import Link from "next/link";
import styled from "styled-components";

// Faixa do portão: ocupa o meio do cabeçalho nas telas grandes. Placa, Entrada e Saída à esquerda; o estado do dia à direita.
export const Faixa = styled.div`
  display: flex;
  flex: 1;
  align-items: center;
  gap: ${({ theme }) => theme.space[3]}px;
  min-width: 0;
`;

export const Acoes = styled.form`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[2]}px;
`;

export const CampoPlaca = styled.input`
  width: 148px;
  height: ${({ theme }) => theme.layout.touchTarget};
  padding: 0 ${({ theme }) => theme.space[3]}px;
  border: 1px solid ${({ theme, "aria-invalid": invalido }) => (invalido === true || invalido === "true" ? theme.colors.danger : theme.colors.borderStrong)};
  border-radius: ${({ theme }) => theme.radii.md};
  background-color: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.text};
  font-family: ${({ theme }) => theme.fontFamilies.mono};
  font-size: ${({ theme }) => theme.fontSizes.md};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  letter-spacing: 0.12em;
  text-transform: uppercase;

  &::placeholder {
    color: ${({ theme }) => theme.colors.textMuted};
    font-family: ${({ theme }) => theme.fontFamilies.sans};
    font-weight: ${({ theme }) => theme.fontWeights.medium};
    letter-spacing: 0;
    text-transform: none;
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.focus};
    outline-offset: 2px;
  }
`;

// Estado do dia: vagas e caixa. Vazio de peso visual: o amarelo é só da Entrada.
export const Estado = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[2]}px;
  margin-left: auto;
  min-width: 0;
`;

export const EstadoLink = styled(Link)`
  display: inline-flex;
  border-radius: ${({ theme }) => theme.radii.full};
  text-decoration: none;

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.focus};
    outline-offset: 2px;
  }
`;
