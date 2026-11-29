"use client";

import { useEffect, useRef } from "react";
import { formatDateTime, formatTime } from "@/components/caixa/format";
import { Logo } from "@/components/ui/Logo";
import { PlateDisplay } from "@/components/ui/PlateDisplay";
import { parseApiDate } from "@/lib/date";
import { Company, Eyebrow, Top } from "./ComprovantePublico.styles";
import { CartaoSucesso, Corpo, IconeSucesso } from "./PagamentoPix.styles";

export interface SaidaRegistradaProps {
  // ISO sem fuso. Sem ele a frase fica sem horário ("—").
  dataHoraSaida: string | null;
  // Só existem quando o comprovante chegou a ser carregado (não no caso de o ticket já ter sido encerrado).
  empresa?: string;
  placa?: string;
}

// Hora da saída; com data só se não for de hoje.
function horarioDaSaida(iso: string | null): string {
  const data = parseApiDate(iso);
  if (!data) {
    return "—";
  }
  return data.toDateString() === new Date().toDateString() ? formatTime(iso) : formatDateTime(iso);
}

// Saída sem valor (tolerância, mensalista ou convênio): não há recibo, então a tela só confirma que a saída foi feita.
export function SaidaRegistrada({ dataHoraSaida, empresa, placa }: SaidaRegistradaProps) {
  const titulo = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    // A troca de tela é automática: leva o foco ao título e começa do topo.
    window.scrollTo(0, 0);
    titulo.current?.focus();
  }, []);

  return (
    <>
      <Top>
        <Logo align="start" size={28} />
        <Eyebrow>Comprovante de entrada</Eyebrow>
        {empresa && <Company as="p">{empresa}</Company>}
      </Top>
      <Corpo>
        <CartaoSucesso $centro role="status" aria-label="Saída registrada">
          <IconeSucesso>
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </IconeSucesso>
          <h1 ref={titulo} tabIndex={-1}>
            Saída registrada
          </h1>
          <p>
            Saída registrada às <strong>{horarioDaSaida(dataHoraSaida)}</strong>.
          </p>
          <p>Não houve cobrança, por isso não há recibo.</p>
          {placa && <PlateDisplay value={placa} size="sm" />}
        </CartaoSucesso>
      </Corpo>
    </>
  );
}
