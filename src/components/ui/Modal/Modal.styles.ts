"use client";

import styled, { css } from "styled-components";

export type ModalSize = "sm" | "md" | "lg";

// Largura máxima por tamanho. No desktop o modal acompanha o conteúdo, entre a largura mínima e a máxima,
// para não ficar maior do que precisa.
const WIDTHS: Record<ModalSize, string> = { sm: "480px", md: "600px", lg: "760px" };
const MIN_WIDTHS: Record<ModalSize, string> = { sm: "360px", md: "440px", lg: "560px" };

// Altura da folha do teclado de toque (publicada pelo KeyboardSheet); sem teclado aberto vale 0.
const TECLADO_ALTURA = "var(--teclado-altura, 0px)";

// Desktop: caixa centralizada com margem, do tamanho do conteúdo. No celular (abaixo de md) o modal ocupa
// a tela toda, com cabeçalho e rodapé fixos e só o corpo rolando.
export const Dialog = styled.dialog<{ $size: ModalSize; $fullScreenOnMobile: boolean }>`
  padding: 0;
  border: 1px solid ${({ theme }) => theme.colors.border};
  background-color: ${({ theme }) => theme.colors.background};
  color: ${({ theme }) => theme.colors.text};
  box-shadow: ${({ theme }) => theme.shadows.md};
  overflow: hidden;

  ${({ $fullScreenOnMobile, $size, theme }) =>
    $fullScreenOnMobile
      ? css`
          width: 100%;
          max-width: none;
          height: calc(100dvh - ${TECLADO_ALTURA});
          max-height: none;
          margin: 0;
          border: none;
          border-radius: 0;

          @media (min-width: ${theme.breakpoints.md}) {
            width: fit-content;
            min-width: min(${MIN_WIDTHS[$size]}, calc(100% - ${theme.space[3] * 2}px));
            /* "auto" esticaria o <dialog> (posicionado com margin auto) até o max-height. */
            height: fit-content;
            margin: auto;
            border: 1px solid ${theme.colors.border};
            border-radius: ${theme.radii.xl};
          }
        `
      : css`
          margin: auto;
          border-radius: ${theme.radii.xl};
          width: calc(100% - ${theme.space[3] * 2}px);

          @media (min-width: ${theme.breakpoints.sm}) {
            width: fit-content;
            min-width: min(${MIN_WIDTHS[$size]}, calc(100% - ${theme.space[3] * 2}px));
          }
        `}

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    max-width: ${({ $size }) => WIDTHS[$size]};
    max-height: calc(100dvh - ${({ theme }) => theme.space[4] * 2}px - ${TECLADO_ALTURA});
  }

  ${({ $fullScreenOnMobile, $size }) =>
    !$fullScreenOnMobile &&
    css`
      max-width: ${WIDTHS[$size]};
      max-height: calc(100dvh - ${TECLADO_ALTURA});
    `}

  /* Modal centralizado: com o teclado aberto ele fica logo acima da folha (a margem inferior só existe então, para não descentralizar). */
  html[data-teclado] & {
    margin-bottom: ${TECLADO_ALTURA};
  }

  &[open] {
    display: flex;
    flex-direction: column;
  }

  &::backdrop {
    background-color: rgba(14, 23, 41, 0.6);
  }
`;

export type ModalTitleAlign = "start" | "center";

// Lado do botão de fechar; com o título centralizado, um espaçador do mesmo tamanho fica à esquerda.
const CLOSE_SIZE = "36px";

export const Header = styled.div<{ $titleAlign: ModalTitleAlign }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.space[3]}px;
  padding: ${({ theme }) => theme.space[3]}px ${({ theme }) => theme.space[4]}px;
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};

  ${({ $titleAlign }) =>
    $titleAlign === "center" &&
    css`
      display: grid;
      grid-template-columns: ${CLOSE_SIZE} minmax(0, 1fr) ${CLOSE_SIZE};
    `}
`;

export const Title = styled.h2<{ $titleAlign: ModalTitleAlign }>`
  font-size: ${({ theme }) => theme.fontSizes.lg};
  font-weight: ${({ theme }) => theme.fontWeights.bold};

  ${({ $titleAlign }) =>
    $titleAlign === "center" &&
    css`
      overflow: hidden;
      text-align: center;
      text-overflow: ellipsis;
      white-space: nowrap;
    `}
`;

export const CloseButton = styled.button`
  display: grid;
  place-items: center;
  width: ${CLOSE_SIZE};
  height: ${CLOSE_SIZE};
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

export const Body = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  gap: ${({ theme }) => theme.space[3]}px;
  padding: ${({ theme }) => theme.space[4]}px;
  overflow-y: auto;
`;

export const Footer = styled.div`
  display: flex;
  flex-direction: column-reverse;
  gap: ${({ theme }) => theme.space[2]}px;
  padding: ${({ theme }) => theme.space[3]}px ${({ theme }) => theme.space[4]}px;
  /* Em celulares com indicador na base, o botão não fica sob ele (sem área segura o valor é o mesmo de antes). */
  padding-bottom: calc(${({ theme }) => theme.space[3]}px + env(safe-area-inset-bottom, 0px));
  border-top: 1px solid ${({ theme }) => theme.colors.border};

  @media (min-width: ${({ theme }) => theme.breakpoints.sm}) {
    flex-direction: row;
    justify-content: flex-end;
  }
`;
