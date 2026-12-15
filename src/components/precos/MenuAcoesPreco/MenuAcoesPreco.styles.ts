"use client";

import styled from "styled-components";

export const Raiz = styled.div`
  position: relative;
`;

export const Botao = styled.button`
  display: inline-grid;
  place-items: center;
  width: ${({ theme }) => theme.layout.touchTarget};
  height: ${({ theme }) => theme.layout.touchTarget};
  border: 0;
  border-radius: ${({ theme }) => theme.radii.lg};
  box-shadow: inset 0 0 0 1.5px ${({ theme }) => theme.colors.borderStrong};
  background-color: transparent;
  color: ${({ theme }) => theme.colors.text};
  font-size: 20px;
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  cursor: pointer;

  &:hover {
    background-color: ${({ theme }) => theme.colors.primarySoft};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.focus};
    outline-offset: 2px;
  }
`;

export const Lista = styled.div`
  position: absolute;
  top: calc(100% + ${({ theme }) => theme.space[1]}px);
  right: 0;
  z-index: 5;
  display: flex;
  flex-direction: column;
  min-width: 190px;
  padding: ${({ theme }) => theme.space[1]}px;
  border-radius: ${({ theme }) => theme.radii.lg};
  box-shadow:
    inset 0 0 0 1px ${({ theme }) => theme.colors.border},
    ${({ theme }) => theme.shadows.md};
  background-color: ${({ theme }) => theme.colors.surface};
`;

export const Item = styled.button<{ $perigo?: boolean }>`
  min-height: ${({ theme }) => theme.layout.touchTarget};
  padding: 0 ${({ theme }) => theme.space[3]}px;
  border: 0;
  border-radius: ${({ theme }) => theme.radii.md};
  background-color: transparent;
  color: ${({ theme, $perigo }) => ($perigo ? theme.colors.danger : theme.colors.text)};
  font-family: inherit;
  font-size: ${({ theme }) => theme.fontSizes.sm};
  text-align: left;
  cursor: pointer;

  &:hover {
    background-color: ${({ theme }) => theme.colors.primarySoft};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.focus};
    outline-offset: -2px;
  }
`;
