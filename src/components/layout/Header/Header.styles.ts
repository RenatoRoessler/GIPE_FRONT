"use client";

import NextLink from "next/link";
import styled, { css } from "styled-components";

export const Bar = styled.header<{ $recolhido?: boolean }>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[3]}px;
  padding: 12px ${({ theme }) => theme.space[3]}px;
  background-color: ${({ theme }) => theme.colors.background};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};

  position: sticky;
  top: 0;
  z-index: 20;

  /* No celular o cabeçalho sai da frente ao rolar para baixo. Com o foco dentro dele (um menu aberto) fica sempre à vista. */
  transform: ${({ $recolhido }) => ($recolhido ? "translateY(-100%)" : "none")};

  @media (prefers-reduced-motion: no-preference) {
    transition: transform 0.2s ease;
  }

  &:focus-within {
    transform: none;
  }

  @media (min-width: ${({ theme }) => theme.breakpoints.lg}) {
    padding: 14px ${({ theme }) => theme.space[5]}px;
  }
`;

export const BrandLink = styled(NextLink)<{ $comTitulo?: boolean }>`
  display: flex;
  flex: none;
  margin-right: ${({ $comTitulo }) => ($comTitulo ? "0" : "auto")};
  border-radius: ${({ theme }) => theme.radii.md};

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.focus};
    outline-offset: 2px;
  }
`;

// Com a faixa do portão no cabeçalho o "Olá" sai: o espaço é do estado do dia.
export const Welcome = styled.div<{ $oculto?: boolean }>`
  display: none;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    display: ${({ $oculto }) => ($oculto ? "none" : "block")};
  }
`;

export const EndGroup = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[3]}px;
  min-width: 0;
`;

export const ThemeToggleButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: ${({ theme }) => theme.layout.touchTarget};
  height: ${({ theme }) => theme.layout.touchTarget};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.full};
  background-color: ${({ theme }) => theme.colors.background};
  color: ${({ theme }) => theme.colors.text};
  cursor: pointer;
  transition: border-color 0.15s ease;

  &:hover {
    border-color: ${({ theme }) => theme.colors.accent};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.focus};
    outline-offset: 2px;
  }
`;

// Controles que só aparecem nas telas grandes: no celular o cabeçalho é apertado e eles moram em outro lugar
// (o tema e o instalar, no menu do avatar; a busca é atalho de teclado, o Ctrl+K).
const soNasTelasGrandes = css`
  display: none;

  @media (min-width: ${({ theme }) => theme.breakpoints.lg}) {
    display: flex;
  }
`;

export const BuscaButton = styled(ThemeToggleButton)`
  ${soNasTelasGrandes}
`;

export const TemaButton = styled(ThemeToggleButton)`
  ${soNasTelasGrandes}
`;

export const SoNasTelasGrandes = styled.div`
  ${soNasTelasGrandes}
`;

// Nome da tela atual, ao lado do logo, só no celular (onde o menu fica numa barra embaixo e o título da página rola para fora).
export const TituloTela = styled.span`
  min-width: 0;
  margin-right: auto;
  overflow: hidden;
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  text-overflow: ellipsis;
  white-space: nowrap;

  @media (min-width: ${({ theme }) => theme.breakpoints.lg}) {
    display: none;
  }
`;

export const Skeleton = styled.div`
  width: 160px;
  height: 20px;
  border-radius: ${({ theme }) => theme.radii.sm};
  background-color: ${({ theme }) => theme.colors.surface};
`;
