"use client";

import styled from "styled-components";

// Lista à esquerda e painel de detalhe à direita. Sem detalhe aberto, a lista ocupa tudo.
export const Grade = styled.div<{ $comPainel: boolean }>`
  display: grid;
  grid-template-columns: ${({ $comPainel }) => ($comPainel ? "minmax(0, 1.25fr) minmax(360px, 1fr)" : "minmax(0, 1fr)")};
  gap: ${({ theme }) => theme.space[4]}px;
  align-items: start;
`;

export const Lista = styled.div`
  min-width: 0;
`;

// Painel fixo ao rolar a lista: o detalhe fica à vista enquanto o operador percorre as linhas.
export const Painel = styled.aside`
  position: sticky;
  top: ${({ theme }) => theme.layout.stickyTop};
  display: flex;
  flex-direction: column;
  max-height: calc(100dvh - ${({ theme }) => theme.layout.stickyTop} - ${({ theme }) => theme.space[3]}px);
  min-width: 0;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.xl};
  background-color: ${({ theme }) => theme.colors.background};
  box-shadow: ${({ theme }) => theme.shadows.sm};
  overflow: hidden;
`;

export const Cabecalho = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.space[3]}px;
  padding: ${({ theme }) => theme.space[3]}px ${({ theme }) => theme.space[4]}px;
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
`;

export const Titulo = styled.h2`
  margin: 0;
  min-width: 0;
  overflow: hidden;
  font-size: ${({ theme }) => theme.fontSizes.lg};
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const Fechar = styled.button`
  display: grid;
  flex: none;
  place-items: center;
  width: 36px;
  height: 36px;
  border: none;
  border-radius: ${({ theme }) => theme.radii.full};
  background-color: ${({ theme }) => theme.colors.surfaceMuted};
  color: ${({ theme }) => theme.colors.text};
  cursor: pointer;

  &:hover {
    background-color: ${({ theme }) => theme.colors.border};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.focus};
    outline-offset: 2px;
  }
`;

export const Corpo = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[3]}px;
  min-height: 0;
  padding: ${({ theme }) => theme.space[4]}px;
  overflow-y: auto;
`;

export const Rodape = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: ${({ theme }) => theme.space[2]}px;
  padding: ${({ theme }) => theme.space[3]}px ${({ theme }) => theme.space[4]}px;
  border-top: 1px solid ${({ theme }) => theme.colors.border};
`;
