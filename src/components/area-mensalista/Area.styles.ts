"use client";

import Link from "next/link";
import styled, { css } from "styled-components";

// Celular: tela cheia. Tablet estreito: coluna sobre o "asfalto". De `md` em diante: layout web, com menu lateral.
export const Fundo = styled.div`
  flex: 1;
  min-height: 100svh;
  display: flex;
  justify-content: center;
  background: ${({ theme }) => theme.colors.background};
  color: ${({ theme }) => theme.colors.text};

  @media (min-width: ${({ theme }) => theme.breakpoints.sm}) {
    background: ${({ theme }) => theme.colors.surfaceInverse};
  }

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    background: ${({ theme }) => theme.colors.background};
  }
`;

export const Coluna = styled.div`
  width: 100%;
  max-width: ${({ theme }) => theme.layout.appClienteWidth};
  display: flex;
  flex-direction: column;
  background: ${({ theme }) => theme.colors.background};

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    max-width: ${({ theme }) => theme.layout.contentMaxWidth};
    flex-direction: row;
    align-items: stretch;
  }
`;

// `$largo`: telas logadas ocupam a área ao lado do menu; as de acesso ficam centralizadas e estreitas.
export const Conteudo = styled.main<{ $largo?: boolean }>`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[3]}px;
  padding: ${({ theme }) => theme.space[4]}px ${({ theme }) => theme.space[4]}px ${({ theme }) => theme.space[5]}px;
  min-width: 0;

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    padding: ${({ theme }) => theme.space[6]}px ${({ theme }) => theme.space[5]}px;
    ${({ theme, $largo }) =>
      !$largo &&
      css`
        max-width: ${theme.layout.appClienteWidth};
        margin: 0 auto;
        justify-content: center;
      `}
  }
`;

// Cartões lado a lado quando há largura; no celular, um embaixo do outro.
export const Grade = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: ${({ theme }) => theme.space[3]}px;

  &&& > * {
    margin-top: 0;
    min-width: 0;
  }

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    grid-template-columns: repeat(auto-fill, minmax(${({ theme }) => theme.layout.credentialWidth}, 1fr));
  }
`;

// Telas de uma coisa só (formulário, PIX, comprovante) não esticam.
export const Estreito = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[3]}px;
  width: 100%;

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    max-width: ${({ theme }) => theme.layout.appClienteWidth};
  }
`;

export const Titulo = styled.h1`
  font-size: ${({ theme }) => theme.fontSizes.subtitle};
  font-weight: ${({ theme }) => theme.fontWeights.extrabold};
  letter-spacing: ${({ theme }) => theme.typography.displayTracking};
  outline: none;
`;

export const Secao = styled.h2`
  margin: ${({ theme }) => theme.space[3]}px 0 ${({ theme }) => theme.space[2]}px;
  font-family: ${({ theme }) => theme.fontFamilies.mono};
  font-size: ${({ theme }) => theme.fontSizes.xs};
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.colors.textMuted};
`;

export const Legenda = styled.p<{ $centro?: boolean }>`
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.textMuted};
  text-align: ${({ $centro }) => ($centro ? "center" : "left")};
`;

export const Mono = styled.span`
  font-family: ${({ theme }) => theme.fontFamilies.mono};
`;

export const Cartao = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[2]}px;
  min-width: 0;
  padding: ${({ theme }) => theme.space[3]}px;
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.lg};

  & + & {
    margin-top: ${({ theme }) => theme.space[2]}px;
  }
`;

export const Linha = styled.div<{ $inicio?: boolean }>`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: ${({ $inicio }) => ($inicio ? "flex-start" : "space-between")};
  gap: ${({ theme }) => theme.space[2]}px;
`;

export const Colunas = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: ${({ theme }) => theme.space[2]}px;

  > * + * {
    margin-top: 0;
  }
`;

export const Centro = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${({ theme }) => theme.space[2]}px;
  text-align: center;
`;

export const Valor = styled.p`
  font-size: ${({ theme }) => theme.fontSizes.xl};
  font-weight: ${({ theme }) => theme.fontWeights.extrabold};
  font-variant-numeric: tabular-nums;
`;

export const Codigo = styled.p`
  font-family: ${({ theme }) => theme.fontFamilies.mono};
  font-size: ${({ theme }) => theme.fontSizes.lg};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  letter-spacing: 0.08em;
`;

export const Aviso = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[2]}px;
  padding: ${({ theme }) => theme.space[3]}px;
  background: ${({ theme }) => theme.colors.warnSoft};
  border: 1px dashed ${({ theme }) => theme.colors.warn};
  border-radius: ${({ theme }) => theme.radii.lg};
  font-size: ${({ theme }) => theme.fontSizes.sm};
`;

export const Dados = styled.dl`
  font-size: ${({ theme }) => theme.fontSizes.sm};

  div {
    display: flex;
    justify-content: space-between;
    gap: ${({ theme }) => theme.space[3]}px;
    padding: ${({ theme }) => theme.space[2]}px 0;
    border-bottom: 1px dashed ${({ theme }) => theme.colors.border};
  }

  div:last-child {
    border-bottom: 0;
  }

  dd {
    min-width: 0;
    text-align: right;
    overflow-wrap: anywhere;
  }
`;

const botao = css`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: ${({ theme }) => theme.layout.touchTarget};
  padding: ${({ theme }) => theme.space[2]}px ${({ theme }) => theme.space[3]}px;
  border-radius: ${({ theme }) => theme.radii.lg};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeights.extrabold};
  text-align: center;
`;

export const BotaoLink = styled(Link)<{ $secundario?: boolean }>`
  ${botao}
  background: ${({ theme, $secundario }) => ($secundario ? "transparent" : theme.colors.primary)};
  border: 1px solid ${({ theme, $secundario }) => ($secundario ? theme.colors.borderStrong : "transparent")};
  color: ${({ theme, $secundario }) => ($secundario ? theme.colors.text : theme.colors.onPrimary)};
`;

export const TextoLink = styled(Link)<{ $centro?: boolean }>`
  display: inline-flex;
  align-items: center;
  align-self: ${({ $centro }) => ($centro ? "center" : "flex-start")};
  min-height: ${({ theme }) => theme.layout.touchTarget};
  color: ${({ theme }) => theme.colors.link};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  text-decoration: underline;
`;

export const CartaoLink = styled(Link)`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[2]}px;
`;

export const Formulario = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[3]}px;
`;

export const TextoContratoBox = styled.div`
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font-size: ${({ theme }) => theme.fontSizes.sm};
`;
