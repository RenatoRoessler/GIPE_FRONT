"use client";

import Link from "next/link";
import styled from "styled-components";

export const Nav = styled.nav`
  position: sticky;
  bottom: 0;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  padding: ${({ theme }) => theme.space[2]}px ${({ theme }) => theme.space[1]}px
    calc(${({ theme }) => theme.space[2]}px + env(safe-area-inset-bottom, 0px));
  background: ${({ theme }) => theme.colors.surface};
  border-top: 1px solid ${({ theme }) => theme.colors.border};
  order: 1;

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    order: 0;
    top: 0;
    align-self: flex-start;
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    gap: ${({ theme }) => theme.space[1]}px;
    width: ${({ theme }) => theme.layout.sideNavExpandedWidth};
    height: 100svh;
    padding: ${({ theme }) => theme.space[4]}px ${({ theme }) => theme.space[3]}px;
    border-top: 0;
    border-right: 1px solid ${({ theme }) => theme.colors.border};
  }
`;

// Marca no topo do menu lateral; no celular a barra inferior não tem.
export const Marca = styled.div`
  display: none;

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    display: flex;
    margin-bottom: ${({ theme }) => theme.space[4]}px;
  }
`;

export const NavItem = styled(Link)<{ $atual: boolean }>`
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-shrink: 0;
  gap: ${({ theme }) => theme.space[1]}px;
  min-width: 0;
  min-height: ${({ theme }) => theme.layout.touchTarget};
  font-size: ${({ theme }) => theme.fontSizes.xs};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  color: ${({ theme, $atual }) => ($atual ? theme.colors.text : theme.colors.textMuted)};

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    flex-direction: row;
    gap: ${({ theme }) => theme.space[3]}px;
    padding: 0 ${({ theme }) => theme.space[2]}px;
    border-radius: ${({ theme }) => theme.radii.md};
    font-size: ${({ theme }) => theme.fontSizes.sm};
    background: ${({ theme, $atual }) => ($atual ? theme.colors.primarySoft : "transparent")};
  }

  svg {
    width: 40px;
    height: 28px;
    padding: ${({ theme }) => theme.space[1]}px ${({ theme }) => theme.space[2]}px;
    border-radius: ${({ theme }) => theme.radii.full};
    background: ${({ theme, $atual }) => ($atual ? theme.colors.primary : "transparent")};
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
`;

export const Contador = styled.span`
  position: absolute;
  top: 0;
  left: calc(50% + ${({ theme }) => theme.space[2]}px);
  display: grid;
  place-items: center;
  min-width: 18px;
  height: 18px;
  padding: 0 ${({ theme }) => theme.space[1]}px;
  border-radius: ${({ theme }) => theme.radii.full};
  background: ${({ theme }) => theme.colors.danger};
  color: ${({ theme }) => theme.colors.onDanger};

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    position: static;
    margin-left: auto;
  }
`;
