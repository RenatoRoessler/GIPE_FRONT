"use client";

import styled, { css } from "styled-components";

export const Frame = styled.div<{ $destaque?: boolean }>`
  display: inline-flex;
  padding: ${({ theme }) => theme.space[2]}px;
  border-radius: ${({ theme }) => theme.radii.sm};
  background-color: #ffffff;
  line-height: 0;

  ${({ $destaque, theme }) =>
    $destaque &&
    css`
      outline: 3px solid ${theme.colors.success};
      outline-offset: 0;
    `}
`;
