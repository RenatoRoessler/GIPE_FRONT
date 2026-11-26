"use client";

import styled, { css, keyframes } from "styled-components";

const pulso = keyframes`
  0%, 100% { box-shadow: 0 0 0 3px transparent; }
  50% { box-shadow: 0 0 0 5px color-mix(in srgb, currentColor 25%, transparent); }
`;

// Corpo das telas de Pix e de Pago, dentro da coluna do comprovante.
export const Corpo = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[3]}px;
  padding: ${({ theme }) => theme.space[3]}px;
  padding-bottom: ${({ theme }) => theme.space[4]}px;

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    /* Abre espaço para o entalhe da moldura. */
    padding-top: ${({ theme }) => theme.space[6]}px;
  }
`;

export const Cartao = styled.section<{ $centro?: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: ${({ $centro }) => ($centro ? "center" : "stretch")};
  gap: ${({ theme }) => theme.space[2]}px;
  padding: ${({ theme }) => theme.space[3]}px;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.lg};
  background-color: ${({ theme }) => theme.colors.background};
  text-align: ${({ $centro }) => ($centro ? "center" : "left")};
`;

export const Rotulo = styled.span`
  color: ${({ theme }) => theme.colors.textMuted};
  font-family: ${({ theme }) => theme.fontFamilies.mono};
  font-size: ${({ theme }) => theme.fontSizes.xs};
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  letter-spacing: 0.12em;
  text-transform: uppercase;
`;

export const Legenda = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.fontSizes.sm};

  strong {
    color: ${({ theme }) => theme.colors.text};
    font-family: ${({ theme }) => theme.fontFamilies.mono};
    font-weight: ${({ theme }) => theme.fontWeights.semibold};
  }
`;

// ===== Cartão escuro do ticket =====

export const CartaoEscuro = styled.section`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[2]}px;
  margin: ${({ theme }) => theme.space[3]}px ${({ theme }) => theme.space[3]}px 0;
  padding: ${({ theme }) => theme.space[3]}px;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.lg};
  background-color: ${({ theme }) => theme.colors.surfaceInverse};
  color: ${({ theme }) => theme.colors.onSurfaceInverse};

  p {
    margin: 0;
    color: ${({ theme }) => theme.colors.onSurfaceInverseMuted};
    font-size: ${({ theme }) => theme.fontSizes.sm};
    line-height: 1.5;
  }

  p strong {
    color: ${({ theme }) => theme.colors.onSurfaceInverse};
  }
`;

export const TopoPix = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[2]}px;

  ${Rotulo} {
    color: ${({ theme }) => theme.colors.onSurfaceInverseMuted};
  }
`;

export const ChipPix = styled.span`
  padding: 2px ${({ theme }) => theme.space[2]}px;
  border-radius: ${({ theme }) => theme.radii.full};
  background-color: ${({ theme }) => theme.colors.pagamento.pix};
  color: ${({ theme }) => theme.colors.surfaceInverse};
  font-size: ${({ theme }) => theme.fontSizes.xs};
  font-weight: ${({ theme }) => theme.fontWeights.extrabold};
`;

// Botão principal do cartão: largura total e alvo de toque confortável.
export const BotaoLargo = styled.div`
  display: flex;
  flex-direction: column;

  button {
    width: 100%;
    min-height: 52px;
  }
`;

export const AvisoInverso = styled.p`
  padding: ${({ theme }) => theme.space[2]}px ${({ theme }) => theme.space[2]}px;
  border-radius: ${({ theme }) => theme.radii.md};
  background-color: ${({ theme }) => theme.colors.warnSoft};
`;

// ===== Tela do Pix =====

export const BarraTopo = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[2]}px;
`;

export const BotaoVoltar = styled.button`
  display: grid;
  place-items: center;
  width: ${({ theme }) => theme.layout.touchTarget};
  height: ${({ theme }) => theme.layout.touchTarget};
  border: 0;
  border-radius: ${({ theme }) => theme.radii.md};
  background: none;
  color: ${({ theme }) => theme.colors.text};
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.focus};
    outline-offset: 2px;
  }
`;

export const TituloTela = styled.h1`
  margin: 0;
  font-size: ${({ theme }) => theme.fontSizes.md};
  font-weight: ${({ theme }) => theme.fontWeights.bold};

  &:focus {
    outline: none;
  }
`;

export const ValorPix = styled.span`
  font-size: ${({ theme }) => theme.fontSizes.xxl};
  font-weight: ${({ theme }) => theme.fontWeights.extrabold};
  letter-spacing: -0.03em;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
`;

export const Validade = styled.span<{ $estado: "valido" | "expirando" | "expirado" }>`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[1]}px;
  margin-top: ${({ theme }) => theme.space[1]}px;
  padding: ${({ theme }) => theme.space[1]}px ${({ theme }) => theme.space[2]}px;
  border-radius: ${({ theme }) => theme.radii.full};
  background-color: ${({ theme, $estado }) => ($estado === "valido" ? theme.colors.warnSoft : $estado === "expirando" ? theme.colors.cautionSoft : theme.colors.dangerSoft)};
  color: ${({ theme }) => theme.colors.text};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeights.bold};

  .tempo {
    font-family: ${({ theme }) => theme.fontFamilies.mono};
    font-variant-numeric: tabular-nums;
  }
`;

// Texto só para leitores de tela (a contagem visual muda a cada segundo; o anúncio, a cada minuto).
export const SoLeitor = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
`;

export const Instrucao = styled.p`
  margin: 0;
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeights.bold};
`;

export const CopiaECola = styled.div<{ $apagado?: boolean }>`
  width: 100%;
  max-height: 120px;
  overflow-y: auto;
  padding: ${({ theme }) => theme.space[2]}px;
  border: 1.5px solid ${({ theme }) => theme.colors.borderStrong};
  border-radius: ${({ theme }) => theme.radii.md};
  background-color: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.textMuted};
  font-family: ${({ theme }) => theme.fontFamilies.mono};
  font-size: ${({ theme }) => theme.fontSizes.xs};
  line-height: 1.4;
  overflow-wrap: anywhere;
  text-align: left;
  user-select: all;
  opacity: ${({ $apagado }) => ($apagado ? 0.45 : 1)};
`;

export const Divisor = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[2]}px;
  width: 100%;
  color: ${({ theme }) => theme.colors.textMuted};
  font-size: ${({ theme }) => theme.fontSizes.xs};

  &::before,
  &::after {
    content: "";
    flex: 1;
    height: 1px;
    background-color: ${({ theme }) => theme.colors.border};
  }
`;

export const QrApagavel = styled.div<{ $apagado?: boolean }>`
  opacity: ${({ $apagado }) => ($apagado ? 0.35 : 1)};
`;

export const CartaoStatus = styled.section<{ $alerta?: boolean }>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[2]}px;
  padding: ${({ theme }) => theme.space[2]}px ${({ theme }) => theme.space[3]}px;
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.lg};
  background-color: ${({ theme }) => theme.colors.background};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeights.bold};
`;

export const Ponto = styled.span<{ $tom: "pix" | "alerta" | "parado" }>`
  flex: none;
  width: 10px;
  height: 10px;
  border-radius: ${({ theme }) => theme.radii.full};
  background-color: ${({ theme, $tom }) => ($tom === "pix" ? theme.colors.pagamento.pix : $tom === "alerta" ? theme.colors.caution : theme.colors.textMuted)};
  color: ${({ theme, $tom }) => ($tom === "pix" ? theme.colors.pagamento.pix : $tom === "alerta" ? theme.colors.caution : theme.colors.textMuted)};

  ${({ $tom }) =>
    $tom !== "parado" &&
    css`
      animation: ${pulso} 1.8s ease-in-out infinite;

      @media (prefers-reduced-motion: reduce) {
        animation: none;
      }
    `}
`;

export const MensagemErro = styled.p`
  margin: 0;
  color: ${({ theme }) => theme.colors.danger};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  text-align: center;
`;

// ===== Tela de Pago =====

export const CartaoSucesso = styled(Cartao)`
  gap: ${({ theme }) => theme.space[1]}px;
  padding: ${({ theme }) => theme.space[4]}px ${({ theme }) => theme.space[3]}px;

  h1 {
    margin: ${({ theme }) => theme.space[1]}px 0 0;
    color: ${({ theme }) => theme.colors.success};
    font-size: ${({ theme }) => theme.fontSizes.subtitle};
    font-weight: ${({ theme }) => theme.fontWeights.extrabold};
    line-height: 1.25;

    &:focus {
      outline: none;
    }
  }

  p {
    margin: 0;
    color: ${({ theme }) => theme.colors.textMuted};
    font-size: ${({ theme }) => theme.fontSizes.sm};
  }

  p strong {
    color: ${({ theme }) => theme.colors.text};
  }
`;

export const IconeSucesso = styled.span`
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border-radius: ${({ theme }) => theme.radii.full};
  background-color: ${({ theme }) => theme.colors.successSoft};
  color: ${({ theme }) => theme.colors.success};
`;

export const Progresso = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[1]}px;
  width: 100%;
  margin-top: ${({ theme }) => theme.space[2]}px;

  .topo {
    display: flex;
    justify-content: space-between;
    color: ${({ theme }) => theme.colors.textMuted};
    font-size: ${({ theme }) => theme.fontSizes.xs};
  }

  .topo .valor {
    color: ${({ theme }) => theme.colors.text};
    font-family: ${({ theme }) => theme.fontFamilies.mono};
    font-weight: ${({ theme }) => theme.fontWeights.semibold};
  }
`;

export const Trilho = styled.div`
  height: 8px;
  overflow: hidden;
  border-radius: ${({ theme }) => theme.radii.full};
  background-color: ${({ theme }) => theme.colors.surfaceMuted};
`;

export const Barra = styled.div<{ $percentual: number; $esgotada?: boolean }>`
  width: ${({ $percentual }) => $percentual}%;
  height: 100%;
  background-color: ${({ theme, $esgotada }) => ($esgotada ? theme.colors.caution : theme.colors.success)};
`;

export const TituloSelo = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[2]}px;

  h2 {
    margin: 0;
    font-size: ${({ theme }) => theme.fontSizes.md};
    font-weight: ${({ theme }) => theme.fontWeights.bold};
  }
`;

export const CodigoTicket = styled.span`
  font-family: ${({ theme }) => theme.fontFamilies.mono};
  font-size: ${({ theme }) => theme.fontSizes.lg};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  letter-spacing: 0.12em;
`;

export const Recibo = styled.dl`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[2]}px;
  margin: 0;
  font-family: ${({ theme }) => theme.fontFamilies.mono};
  font-size: ${({ theme }) => theme.fontSizes.sm};

  .linha {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: ${({ theme }) => theme.space[2]}px;
  }

  dt {
    color: ${({ theme }) => theme.colors.textMuted};
  }

  dd {
    display: flex;
    align-items: center;
    gap: ${({ theme }) => theme.space[1]}px;
    margin: 0;
    font-weight: ${({ theme }) => theme.fontWeights.semibold};
    font-variant-numeric: tabular-nums;
    overflow-wrap: anywhere;
    text-align: right;
  }

  .id {
    font-size: ${({ theme }) => theme.fontSizes.xs};
  }

  .separador {
    border-top: 1.5px dashed ${({ theme }) => theme.colors.border};
  }
`;

export const MarcadorPix = styled.span`
  width: 8px;
  height: 8px;
  border-radius: 2px;
  background-color: ${({ theme }) => theme.colors.pagamento.pix};
`;

export const Aviso = styled.p`
  margin: 0;
  padding: ${({ theme }) => theme.space[2]}px ${({ theme }) => theme.space[3]}px;
  border-radius: ${({ theme }) => theme.radii.lg};
  background-color: ${({ theme }) => theme.colors.warnSoft};
  color: ${({ theme }) => theme.colors.text};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  line-height: 1.4;
`;

export const AcoesPago = styled.div`
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  gap: ${({ theme }) => theme.space[2]}px;

  button {
    min-height: 48px;
  }
`;

// Selo "Pago" do ticket (quem já pagou e voltou a ver o ticket).
export const SeloPago = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space[2]}px;
  margin: ${({ theme }) => theme.space[3]}px ${({ theme }) => theme.space[3]}px 0;
  padding: ${({ theme }) => theme.space[2]}px ${({ theme }) => theme.space[3]}px;
  border-radius: ${({ theme }) => theme.radii.lg};
  background-color: ${({ theme }) => theme.colors.successSoft};
  color: ${({ theme }) => theme.colors.text};
  font-size: ${({ theme }) => theme.fontSizes.sm};

  svg {
    flex: none;
    color: ${({ theme }) => theme.colors.success};
  }
`;
