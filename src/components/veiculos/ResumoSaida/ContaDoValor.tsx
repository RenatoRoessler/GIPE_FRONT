"use client";

import { formatBRL } from "@/lib/money";
import { VisuallyHidden } from "../Saida.styles";
import type { LinhaConta } from "../saida";
import { ContaLinhas } from "./ResumoSaida.styles";

export interface ContaDoValorProps {
  linhas: LinhaConta[];
}

// O abatimento aparece com "−" na tela e "menos" para leitores de tela.
export function ContaDoValor({ linhas }: ContaDoValorProps) {
  return (
    <ContaLinhas aria-label="Como o valor foi calculado">
      {linhas.map((linha) => (
        <div key={linha.rotulo}>
          <dt>{linha.rotulo}</dt>
          <dd>
            {linha.desconto && (
              <>
                <VisuallyHidden>menos </VisuallyHidden>
                <span aria-hidden="true">− </span>
              </>
            )}
            {formatBRL(linha.valor)}
          </dd>
        </div>
      ))}
    </ContaLinhas>
  );
}
