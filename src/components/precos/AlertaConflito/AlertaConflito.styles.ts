"use client";

import styled from "styled-components";

export const Alerta = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[1]}px;
  padding: ${({ theme }) => theme.space[3]}px;
  border-radius: ${({ theme }) => theme.radii.lg};
  box-shadow: inset 0 0 0 1px ${({ theme }) => theme.colors.caution};
  background-color: ${({ theme }) => theme.colors.cautionSoft};
  font-size: ${({ theme }) => theme.fontSizes.sm};
`;

export const Titulo = styled.strong`
  color: ${({ theme }) => theme.colors.text};
`;

export const Texto = styled.span`
  color: ${({ theme }) => theme.colors.text};
`;
