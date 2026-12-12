"use client";

import styled from "styled-components";

// Cartão escuro do bloco de gorjeta (o mesmo padrão do pagamento antecipado do ticket). Fora da impressão e do PDF.
export const Bloco = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[3]}px;
  margin: ${({ theme }) => theme.space[3]}px ${({ theme }) => theme.space[3]}px 0;
  padding: ${({ theme }) => theme.space[3]}px;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.lg};
  background-color: ${({ theme }) => theme.colors.surfaceInverse};
  color: ${({ theme }) => theme.colors.onSurfaceInverse};

  @media print {
    display: none;
  }
`;

// Texto de apoio sobre o cartão escuro. Só ele recebe as cores claras: avisos de outros componentes mantêm as suas.
export const Apoio = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.colors.onSurfaceInverseMuted};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  line-height: 1.5;

  strong {
    color: ${({ theme }) => theme.colors.onSurfaceInverse};
  }
`;

export const Rotulo = styled.h2`
  margin: 0;
  color: ${({ theme }) => theme.colors.onSurfaceInverseMuted};
  font-size: ${({ theme }) => theme.fontSizes.xs};
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  letter-spacing: 0.08em;
  text-transform: uppercase;
`;

// Painel claro dentro do cartão escuro: os chips e o campo de valor têm cores próprias de tema claro/escuro, e o texto deles
// precisa de um fundo que não seja o asfalto do cartão.
export const Painel = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[3]}px;
  padding: ${({ theme }) => theme.space[3]}px;
  border-radius: ${({ theme }) => theme.radii.md};
  background-color: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.text};
`;

// Botão principal do cartão: largura total e alvo de toque confortável.
export const BotaoLargo = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[2]}px;

  button {
    width: 100%;
    min-height: 52px;
  }
`;

export const Resumo = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[1]}px;
`;

export const ValorResumo = styled.span`
  color: ${({ theme }) => theme.colors.onSurfaceInverse};
  font-size: ${({ theme }) => theme.fontSizes.xl};
  font-weight: ${({ theme }) => theme.fontWeights.extrabold};
  font-variant-numeric: tabular-nums;
`;

// Link-botão para trocar o valor: texto claro sobre o cartão escuro.
export const AcaoSecundaria = styled.button`
  min-height: ${({ theme }) => theme.layout.touchTarget};
  padding: 0 ${({ theme }) => theme.space[2]}px;
  border: none;
  background: none;
  color: ${({ theme }) => theme.colors.onSurfaceInverse};
  font: inherit;
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  text-decoration: underline;
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.onSurfaceInverse};
    outline-offset: 2px;
  }
`;

export const Erro = styled(Apoio)`
  padding: ${({ theme }) => theme.space[2]}px;
  border-radius: ${({ theme }) => theme.radii.md};
  background-color: ${({ theme }) => theme.colors.dangerSoft};
  color: ${({ theme }) => theme.colors.onSurfaceInverse};
`;

// Estado "paga": cartão claro com selo de sucesso. Também fora da impressão.
export const Confirmada = styled.section`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[3]}px;
  margin: ${({ theme }) => theme.space[3]}px ${({ theme }) => theme.space[3]}px 0;
  padding: ${({ theme }) => theme.space[3]}px;
  border: 1px solid ${({ theme }) => theme.colors.success};
  border-radius: ${({ theme }) => theme.radii.lg};
  background-color: ${({ theme }) => theme.colors.successSoft};
  color: ${({ theme }) => theme.colors.text};

  p {
    margin: 0;
    font-size: ${({ theme }) => theme.fontSizes.sm};
    line-height: 1.5;
  }

  @media print {
    display: none;
  }
`;

export const Selo = styled.span`
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: ${({ theme }) => theme.radii.full};
  background-color: ${({ theme }) => theme.colors.success};
  color: ${({ theme }) => theme.colors.onSuccess};
`;
