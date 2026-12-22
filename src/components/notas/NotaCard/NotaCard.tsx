"use client";

import { formatDate, formatDateTime } from "@/components/caixa/format";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDocumentoAuto, normalizeDocumento } from "@/lib/documento";
import { formatBRL } from "@/lib/money";
import type { NotaFiscal } from "@/types/notaFiscal";
import { ehAtrasada, rotuloIdade, tituloNota, type TipoLista } from "../notas";
import { Acoes, Apoio, Cartao, Etiquetas, Linhas, Titulo, Topo, Valor } from "./NotaCard.styles";

export interface NotaCardProps {
  nota: NotaFiscal;
  tipo: TipoLista;
  hoje: Date;
  duplicada: boolean;
  onLancar: (nota: NotaFiscal) => void;
  onDetalhes: (nota: NotaFiscal) => void;
  onEditar: (nota: NotaFiscal) => void;
}

// CPF tem 11 caracteres; o resto é CNPJ.
function rotuloDocumento(documento: string): string {
  return `${normalizeDocumento(documento).length === 11 ? "CPF" : "CNPJ"} ${formatDocumentoAuto(documento)}`;
}

export function NotaCard({ nota, tipo, hoje, duplicada, onLancar, onDetalhes, onEditar }: NotaCardProps) {
  const lancada = tipo === "lancadas";
  const idade = rotuloIdade(nota, hoje);

  return (
    <Cartao aria-label={tituloNota(nota)}>
      <Topo>
        <Titulo>{tituloNota(nota)}</Titulo>
        {nota.valor !== null && <Valor>{formatBRL(nota.valor)}</Valor>}
      </Topo>
      <Linhas>
        <p>{nota.nome ?? nota.email ?? "Cliente não informado"}</p>
        <Apoio>{nota.documento ? rotuloDocumento(nota.documento) : nota.nome ? null : "Nome não informado"}</Apoio>
        {lancada ? (
          <Apoio>
            Nota nº <strong>{nota.numeroNfse ?? "—"}</strong> · emitida em {formatDate(nota.dataEmissaoNfse ?? nota.dataLancamento)}
          </Apoio>
        ) : (
          <Apoio>
            {nota.descricaoFormaPagamento ? `Pago com ${nota.descricaoFormaPagamento} · ` : ""}solicitada em {formatDateTime(nota.dataSolicitacao)}
          </Apoio>
        )}
      </Linhas>
      <Etiquetas>
        {lancada ? <StatusBadge tone="success">Lançada</StatusBadge> : idade && <StatusBadge tone={ehAtrasada(nota, hoje) ? "caution" : "neutral"}>{idade}</StatusBadge>}
        {nota.documento === null && <StatusBadge tone="caution">Sem CPF/CNPJ</StatusBadge>}
        {duplicada && <StatusBadge tone="caution">Possível duplicada</StatusBadge>}
      </Etiquetas>
      <Acoes>
        {lancada ? (
          <>
            <Button type="button" variant="secondary" onClick={() => onDetalhes(nota)}>
              Detalhes
            </Button>
            {nota.nfseEmissaoGuid === null && (
              <Button type="button" variant="secondary" onClick={() => onEditar(nota)}>
                Editar
              </Button>
            )}
          </>
        ) : (
          <>
            <Button type="button" onClick={() => onLancar(nota)}>
              Lançar nota
            </Button>
            <Button type="button" variant="secondary" onClick={() => onDetalhes(nota)}>
              Detalhes
            </Button>
          </>
        )}
      </Acoes>
    </Cartao>
  );
}
