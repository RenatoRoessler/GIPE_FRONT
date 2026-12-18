"use client";

import NextLink from "next/link";
import styled from "styled-components";
import type { FiltroTipo } from "../filtros";
import { corDoTipo } from "../tipoRegra";

export const Detalhe = styled.article`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[3]}px;
  min-width: 0;
  max-width: 720px;
`;

// Nome e ações na mesma linha, em qualquer largura: Editar não desce para uma linha própria.
export const Cabecalho = styled.header`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: ${({ theme }) => theme.space[3]}px;
`;

export const Identificacao = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[2]}px;
  min-width: 0;
`;

export const Titulo = styled.h2`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.display};
  font-size: ${({ theme }) => theme.fontSizes.subtitle};
  font-weight: ${({ theme }) => theme.fontWeights.extrabold};
  letter-spacing: ${({ theme }) => theme.typography.displayTracking};
  line-height: 1.1;
  overflow-wrap: anywhere;
`;

export const Meta = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${({ theme }) => theme.space[2]}px;
`;

export const Tipo = styled.span<{ $tipo: FiltroTipo }>`
  padding: 2px ${({ theme }) => theme.space[2]}px;
  border-radius: ${({ theme }) => theme.radii.sm};
  box-shadow: inset 0 0 0 1px ${({ theme, $tipo }) => corDoTipo(theme, $tipo)};
  font-size: ${({ theme }) => theme.fontSizes.xs};
  font-weight: ${({ theme }) => theme.fontWeights.extrabold};
  letter-spacing: 0.04em;
  text-transform: uppercase;
`;

export const Acoes = styled.div`
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: ${({ theme }) => theme.space[2]}px;
`;

// Mesma aparência do botão secundário: é um link para a edição, não uma ação da tela.
export const EditarLink = styled(NextLink)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: ${({ theme }) => theme.layout.touchTarget};
  padding: 0 ${({ theme }) => theme.space[4]}px;
  border-radius: ${({ theme }) => theme.radii.full};
  box-shadow: inset 0 0 0 1.5px ${({ theme }) => theme.colors.borderStrong};
  color: ${({ theme }) => theme.colors.text};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeights.extrabold};
  text-decoration: none;

  &:hover {
    background-color: ${({ theme }) => theme.colors.primarySoft};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.focus};
    outline-offset: 2px;
  }
`;

// O painel da aba ativa empilha os blocos com o mesmo espaçamento.
export const Abas = styled.div`
  [role="tabpanel"] {
    display: flex;
    flex-direction: column;
    gap: ${({ theme }) => theme.space[3]}px;
    padding-top: ${({ theme }) => theme.space[3]}px;
  }
`;

export const VoltarArea = styled.div`
  display: flex;
`;

export const Estado = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: ${({ theme }) => theme.space[3]}px;
`;

export const SkeletonBloco = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[3]}px;
`;
