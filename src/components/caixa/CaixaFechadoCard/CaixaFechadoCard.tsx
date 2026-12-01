"use client";

import { ListaItem } from "@/components/ui/ListaItem";
import type { CaixaFechado } from "@/types/caixa";
import { Diferenca } from "../Diferenca";
import { formatDateTime, formatMoeda } from "../format";
import { Periodo, Responsaveis, Topo, Totais } from "./CaixaFechadoCard.styles";

export interface CaixaFechadoCardProps {
  caixa: CaixaFechado;
}

// Um caixa fechado em poucas linhas: o cartão inteiro abre o extrato.
export function CaixaFechadoCard({ caixa }: CaixaFechadoCardProps) {
  const abertura = formatDateTime(caixa.dataHoraAbertura);
  return (
    <ListaItem href={`/caixa/historico/${caixa.caixaId}`} aria-label={`Ver extrato do caixa aberto em ${abertura}`}>
      <Topo>
        <Periodo>
          {abertura} → {formatDateTime(caixa.dataHoraFechamento ?? null)}
        </Periodo>
        <Diferenca value={caixa.totalDiferenca ?? null} semConferencia="Sem conferência" />
      </Topo>
      <Responsaveis>
        Abriu {caixa.abriu || "—"} · Fechou {caixa.fechou || "—"}
      </Responsaveis>
      <Totais>
        <span>
          Entradas <b>{formatMoeda(caixa.valorTotalEntrada)}</b>
        </span>
        <span>
          Saídas <b>{formatMoeda(caixa.valorTotalSaida)}</b>
        </span>
        <span>
          Fechamento <b>{formatMoeda(caixa.valorTotalFechamento)}</b>
        </span>
      </Totais>
    </ListaItem>
  );
}
