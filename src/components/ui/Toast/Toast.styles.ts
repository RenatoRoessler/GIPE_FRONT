"use client";

import styled, { keyframes } from "styled-components";

export type ToastVariant = "success" | "error";

const slideIn = keyframes`
  from {
    opacity: 0;
    transform: translate(-50%, -12px);
  }
  to {
    opacity: 1;
    transform: translate(-50%, 0);
  }
`;

// Pílula escura e compacta, com um ponto na cor do estado; some sozinha em instantes.
export const ToastWrapper = styled.div<{ $variant: ToastVariant }>`
  position: fixed;
  top: ${({ theme }) => theme.space[4]}px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 100;
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[2]}px;
  width: max-content;
  max-width: calc(100vw - ${({ theme }) => theme.space[4] * 2}px);
  padding: ${({ theme }) => theme.space[2]}px ${({ theme }) => theme.space[3]}px;
  border-radius: ${({ theme }) => theme.radii.full};
  border: 1px solid ${({ theme }) => theme.colors.borderStrong};
  background-color: ${({ theme }) => theme.colors.surfaceInverse};
  color: ${({ theme }) => theme.colors.onSurfaceInverse};
  box-shadow: ${({ theme }) => theme.shadows.md};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  animation: ${slideIn} 0.2s ease;

  &::before {
    content: "";
    flex-shrink: 0;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background-color: ${({ $variant, theme }) => ($variant === "success" ? theme.colors.success : theme.colors.danger)};
  }

  @media (min-width: ${({ theme }) => theme.breakpoints.sm}) {
    max-width: 360px;
  }
`;

// Ação do aviso: texto sublinhado sobre o fundo escuro, com alvo de toque mínimo.
export const ToastAction = styled.button`
  min-height: ${({ theme }) => theme.layout.touchTarget};
  margin: -${({ theme }) => theme.space[2]}px -${({ theme }) => theme.space[2]}px -${({ theme }) => theme.space[2]}px 0;
  padding: 0 ${({ theme }) => theme.space[3]}px;
  border: none;
  border-radius: ${({ theme }) => theme.radii.full};
  background: none;
  color: inherit;
  font: inherit;
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  text-decoration: underline;
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.focus};
    outline-offset: -2px;
  }
`;
