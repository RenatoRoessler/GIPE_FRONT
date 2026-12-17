"use client";

import styled from "styled-components";

// Telas do ticket do cliente: cartões brancos sobre o fundo de giz, uma coluna só.
export const Corpo = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[3]}px;
  padding: ${({ theme }) => theme.space[4]}px ${({ theme }) => theme.space[3]}px;

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    /* Abre espaço para o entalhe da moldura. */
    padding-top: ${({ theme }) => theme.space[6]}px;
  }
`;

export const Empresa = styled.header`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[0]}px;

  h1 {
    font-size: ${({ theme }) => theme.fontSizes.subtitle};
    line-height: 1.3;
    font-weight: ${({ theme }) => theme.fontWeights.bold};
  }

  p {
    color: ${({ theme }) => theme.colors.textMuted};
    font-size: ${({ theme }) => theme.fontSizes.sm};
  }
`;

export const Cartao = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[3]}px;
  padding: ${({ theme }) => theme.space[3] + 4}px;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.xl};
  background-color: ${({ theme }) => theme.colors.surface};
`;

export const CartaoCentro = styled(Cartao)`
  text-align: center;

  h2 {
    font-size: 18px;
    font-weight: ${({ theme }) => theme.fontWeights.bold};
  }

  p {
    color: ${({ theme }) => theme.colors.textMuted};
    font-size: ${({ theme }) => theme.fontSizes.sm};
  }
`;

export const LinhaStatus = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.space[3]}px;
  font-size: ${({ theme }) => theme.fontSizes.sm};
`;

export const Status = styled.span<{ $tom: "success" | "danger" }>`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[2]}px;
  color: ${({ theme, $tom }) => theme.colors[$tom]};
  font-weight: ${({ theme }) => theme.fontWeights.bold};

  &::before {
    content: "";
    flex: none;
    width: 10px;
    height: 10px;
    border-radius: ${({ theme }) => theme.radii.full};
    background-color: currentColor;
  }
`;

export const Discreto = styled.span`
  color: ${({ theme }) => theme.colors.textMuted};
`;

// Bloco do valor: asfalto com o número em amarelo faixa.
export const Valor = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[1]}px;
  padding: ${({ theme }) => theme.space[3] - 2}px ${({ theme }) => theme.space[3]}px;
  border-radius: ${({ theme }) => theme.radii.lg};
  background-color: ${({ theme }) => theme.colors.surfaceInverse};
  color: ${({ theme }) => theme.colors.onSurfaceInverseMuted};
  font-size: ${({ theme }) => theme.fontSizes.sm};

  .rotulo {
    font-size: 15px;
    font-weight: ${({ theme }) => theme.fontWeights.medium};
  }
`;

// Número grande do ticket (valor ou horário limite).
export const Destaque = styled.p<{ $cor?: "primary" | "success" | "text" }>`
  color: ${({ theme, $cor = "text" }) => theme.colors[$cor]};
  font-size: 48px;
  font-weight: ${({ theme }) => theme.fontWeights.extrabold};
  line-height: 54px;
  letter-spacing: -0.03em;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
`;

export const Rotulo = styled.p`
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: 15px;
  font-weight: ${({ theme }) => theme.fontWeights.medium};
`;

export const Apoio = styled.p`
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.fontSizes.sm};
`;

export const Chamada = styled.p`
  font-size: 16px;
  font-weight: ${({ theme }) => theme.fontWeights.bold};
`;

export const Texto = styled.p`
  font-size: ${({ theme }) => theme.fontSizes.sm};
  line-height: 1.5;
`;

// Aviso tracejado em amarelo (mudança de valor ou diferença a pagar).
export const AvisoAmarelo = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[0] + 2}px;
  padding: ${({ theme }) => theme.space[2] + 4}px 14px;
  border: 1px dashed ${({ theme }) => theme.colors.warn};
  border-radius: ${({ theme }) => theme.radii.lg};
  background-color: ${({ theme }) => theme.colors.warnSoft};
  font-size: ${({ theme }) => theme.fontSizes.sm};

  strong {
    color: ${({ theme }) => theme.colors.text};
    font-size: 15px;
  }
`;

export const BotaoPagar = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: 56px;
  border: 0;
  border-radius: ${({ theme }) => theme.radii.lg};
  background-color: ${({ theme }) => theme.colors.primary};
  color: ${({ theme }) => theme.colors.onPrimary};
  font-family: inherit;
  font-size: 17px;
  font-weight: ${({ theme }) => theme.fontWeights.extrabold};
  cursor: pointer;

  &:hover:not(:disabled) {
    background-color: ${({ theme }) => theme.colors.primaryHover};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.focus};
    outline-offset: 3px;
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

export const Codigo = styled.span`
  font-family: ${({ theme }) => theme.fontFamilies.mono};
  font-size: ${({ theme }) => theme.fontSizes.lg};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  letter-spacing: 0.12em;
`;

export const QrBloco = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${({ theme }) => theme.space[2]}px;
`;

// Parte de baixo de um cartão, separada por tracejado.
export const Divisoria = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[2] + 2}px;
  padding-top: ${({ theme }) => theme.space[3] - 2}px;
  border-top: 1px dashed ${({ theme }) => theme.colors.border};
`;

export const Veiculo = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[3] - 2}px;

  .nome {
    font-size: ${({ theme }) => theme.fontSizes.md};
    font-weight: ${({ theme }) => theme.fontWeights.bold};
    line-height: 1.4;
  }

  .detalhe {
    color: ${({ theme }) => theme.colors.textMuted};
    font-size: ${({ theme }) => theme.fontSizes.sm};
  }
`;

export const Placa = styled.span`
  padding: ${({ theme }) => theme.space[2]}px ${({ theme }) => theme.space[3] - 4}px;
  border: 2px solid ${({ theme }) => theme.colors.text};
  border-radius: ${({ theme }) => theme.radii.sm + 2}px;
  background-color: ${({ theme }) => theme.colors.surfaceMuted};
  font-family: ${({ theme }) => theme.fontFamilies.mono};
  font-size: ${({ theme }) => theme.fontSizes.lg};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  letter-spacing: 0.06em;
  white-space: nowrap;
`;

// Linha "rótulo ... valor".
export const Linha = styled.div<{ $tom?: "success" }>`
  display: flex;
  justify-content: space-between;
  gap: ${({ theme }) => theme.space[3] - 4}px;
  font-size: 15px;
  line-height: 22px;

  dd,
  .valor {
    margin: 0;
    font-weight: ${({ theme }) => theme.fontWeights.bold};
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  ${({ theme, $tom }) => ($tom === "success" ? `color: ${theme.colors.success};` : "")}
`;

export const Conta = styled.dl`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[2] - 2}px;
  margin: 0;
  padding: ${({ theme }) => theme.space[2] + 4}px 14px;
  border-radius: ${({ theme }) => theme.radii.lg};
  background-color: ${({ theme }) => theme.colors.background};

  .total {
    padding-top: ${({ theme }) => theme.space[2] - 2}px;
    border-top: 1px dashed ${({ theme }) => theme.colors.borderStrong};
  }
`;

export const Rodape = styled.footer`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${({ theme }) => theme.space[1]}px;
  margin-top: auto;
  padding-top: ${({ theme }) => theme.space[3] - 4}px;
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: 13px;
  line-height: 20px;

  .marca {
    display: flex;
    align-items: center;
    gap: ${({ theme }) => theme.space[2]}px;
  }
`;

export const Instrucao = styled.p`
  font-size: 15px;
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  text-align: center;
`;

export const TituloCartao = styled.h2`
  font-size: 18px;
  font-weight: ${({ theme }) => theme.fontWeights.bold};
`;
