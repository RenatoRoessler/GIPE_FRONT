"use client";

import { useId, useState } from "react";
import { ListaItem } from "@/components/ui/ListaItem";
import { StatusBadge, type StatusBadgeProps } from "@/components/ui/StatusBadge";
import type { Movimento } from "@/types/caixa";
import { rotuloTipoMovimento } from "../exportCsv";
import { formaPagamentoLabel, formatDateTime, formatMoeda } from "../format";
import { Valor } from "../MovimentosLista.styles";
import { DataHora, Detalhe, Linha, Raiz, Tipo } from "./MovimentoItem.styles";

const TOM_TIPO: Record<Movimento["tipo"], NonNullable<StatusBadgeProps["tone"]>> = {
  entrada: "success",
  saida: "danger",
  sangria: "warn",
};

export interface MovimentoItemProps {
  movimento: Movimento;
}

function Indicador({ aberto }: { aberto: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={aberto ? "m6 15 6-6 6 6" : "m6 9 6 6 6-6"} />
    </svg>
  );
}

// Movimento em duas linhas no celular (tipo, forma, valor e data/hora); usuário e motivo aparecem ao tocar.
export function MovimentoItem({ movimento }: MovimentoItemProps) {
  const [aberto, setAberto] = useState(false);
  const detalheId = useId();
  const entrada = movimento.tipo === "entrada";

  return (
    <Raiz>
      <ListaItem onClick={() => setAberto((atual) => !atual)} aria-expanded={aberto} aria-controls={aberto ? detalheId : undefined} indicador={<Indicador aberto={aberto} />}>
        <Linha>
          <Tipo>
            <StatusBadge tone={TOM_TIPO[movimento.tipo]}>{rotuloTipoMovimento(movimento.tipo)}</StatusBadge>
            {movimento.formaPagamento === null ? "—" : formaPagamentoLabel(movimento.formaPagamento)}
          </Tipo>
          <Valor $tom={entrada ? "success" : "danger"}>
            {entrada ? "+" : "−"} {formatMoeda(movimento.valor)}
          </Valor>
        </Linha>
        <DataHora>{formatDateTime(movimento.dataHora)}</DataHora>
      </ListaItem>
      {aberto && (
        <Detalhe id={detalheId}>
          <dt>Usuário</dt>
          <dd>{movimento.usuario || "—"}</dd>
          <dt>Motivo</dt>
          <dd>{movimento.motivo || "—"}</dd>
        </Detalhe>
      )}
    </Raiz>
  );
}
