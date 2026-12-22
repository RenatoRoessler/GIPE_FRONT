"use client";

import { formatDateTime } from "@/components/caixa/format";
import { formatBRL } from "@/lib/money";
import type { NotaFiscal } from "@/types/notaFiscal";
import { tituloNota } from "../notas";
import { Bloco } from "./ResumoPedido.styles";

// Quem é o pedido, em poucas linhas: usado no topo de todos os diálogos de notas.
export function ResumoPedido({ nota }: { nota: NotaFiscal }) {
  return (
    <Bloco>
      <strong>
        {tituloNota(nota)}
        {nota.valor !== null && ` · ${formatBRL(nota.valor)}`}
      </strong>
      <span>{[nota.nome ?? "Nome não informado", nota.email].filter(Boolean).join(" · ")}</span>
      <span>
        {nota.descricaoFormaPagamento ? `Pago com ${nota.descricaoFormaPagamento} em ` : "Solicitada em "}
        {formatDateTime(nota.dataSolicitacao)}
      </span>
    </Bloco>
  );
}
