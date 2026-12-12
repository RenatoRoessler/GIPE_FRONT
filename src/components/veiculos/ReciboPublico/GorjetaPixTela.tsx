"use client";

import { PagamentoPixTela, type PagamentoPixTelaProps } from "../ComprovantePublico/PagamentoPixTela";

export interface GorjetaPixTelaProps extends Omit<PagamentoPixTelaProps, "empresa" | "placa" | "titulo" | "rotulo" | "legenda" | "rotuloVoltar"> {
  operador: string;
  placa: string;
}

// A tela do Pix do ticket, com os textos da gorjeta: o valor vai para o operador que deu a saída.
export function GorjetaPixTela({ operador, placa, ...resto }: GorjetaPixTelaProps) {
  return (
    <PagamentoPixTela
      titulo="Gorjeta por Pix"
      rotulo={`Para ${operador}`}
      legenda={
        <>
          Recibo da placa <strong>{placa}</strong>
        </>
      }
      rotuloVoltar="Voltar ao recibo"
      {...resto}
    />
  );
}
