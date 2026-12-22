"use client";

import { formatDate, formatDateTime } from "@/components/caixa/format";
import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { InlineNotice } from "@/components/ui/InlineNotice";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatDocumentoAuto, normalizeDocumento } from "@/lib/documento";
import type { NotaFiscal } from "@/types/notaFiscal";
import { podeDesfazer } from "../notas";
import { ResumoPedido } from "../ResumoPedido";
import { useDetalheNota } from "../useNotas";
import { Corpo, Dados, Historico, Subtitulo } from "./DetalheNotaModal.styles";

export interface DetalheNotaModalProps {
  // A nota como a lista a conhece; o detalhe traz o histórico e pode atualizar os dados.
  nota: NotaFiscal;
  duplicada: boolean;
  onClose: () => void;
  onLancar: (nota: NotaFiscal) => void;
  onEditar: (nota: NotaFiscal) => void;
  onDesfazer: (nota: NotaFiscal) => void;
  onDescartar: (nota: NotaFiscal) => void;
}

export function DetalheNotaModal({ nota: daLista, duplicada, onClose, onLancar, onEditar, onDesfazer, onDescartar }: DetalheNotaModalProps) {
  const { data, isPending, isError, refetch, isFetching } = useDetalheNota(daLista.notaFiscalId);
  const nota = data?.pedido && data.pedido.notaFiscalId !== null ? data.pedido : daLista;
  const lancada = nota.dataLancamento !== null;
  const historico = [...(data?.historico ?? [])].sort((a, b) => (b.data ?? "").localeCompare(a.data ?? ""));

  return (
    <Modal
      open
      size="md"
      title={lancada ? `Nota nº ${nota.numeroNfse ?? "—"}` : "Pedido de nota"}
      onClose={onClose}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Fechar
          </Button>
          {lancada && podeDesfazer(nota) && (
            <Button type="button" variant="secondary" onClick={() => onDesfazer(nota)}>
              Desfazer lançamento
            </Button>
          )}
          {!lancada && (
            <Button type="button" variant="secondary" onClick={() => onDescartar(nota)}>
              Descartar pedido
            </Button>
          )}
          {lancada ? (
            nota.nfseEmissaoGuid === null && (
              <Button type="button" onClick={() => onEditar(nota)}>
                Editar
              </Button>
            )
          ) : (
            <Button type="button" onClick={() => onLancar(nota)}>
              Lançar nota
            </Button>
          )}
        </>
      }
    >
      <Corpo>
        <ResumoPedido nota={nota} />
        <Dados>
          <dt>CPF/CNPJ</dt>
          <dd>{nota.documento ? `${normalizeDocumento(nota.documento).length === 11 ? "CPF" : "CNPJ"} ${formatDocumentoAuto(nota.documento)}` : "Não informado"}</dd>
          {lancada && (
            <>
              <dt>Emissão</dt>
              <dd>{formatDate(nota.dataEmissaoNfse ?? nota.dataLancamento)}</dd>
              <dt>Código de verificação</dt>
              <dd>{nota.codigoVerificacao ?? "Não informado"}</dd>
              {nota.chaveAcesso && (
                <>
                  <dt>Chave de acesso</dt>
                  <dd>{nota.chaveAcesso}</dd>
                </>
              )}
              {nota.possuiPdf && (
                <>
                  <dt>PDF</dt>
                  <dd>PDF anexado</dd>
                </>
              )}
            </>
          )}
        </Dados>
        {duplicada && !lancada && (
          <InlineNotice variant="warning">
            Há outro pedido com o mesmo cliente, placa e valor, feito com poucos minutos de diferença. Confira antes de lançar os dois.
          </InlineNotice>
        )}
        <Subtitulo>Histórico</Subtitulo>
        {isPending && (
          <div role="status" aria-label="Carregando histórico">
            <Skeleton height="48px" />
          </div>
        )}
        {isError && (
          <>
            <ErrorBanner role="alert">Não foi possível carregar o histórico.</ErrorBanner>
            <Button type="button" variant="secondary" size="sm" onClick={() => void refetch()} disabled={isFetching}>
              Tentar novamente
            </Button>
          </>
        )}
        {data && (
          <Historico>
            {historico.map((fato, indice) => (
              <li key={`${fato.data}-${indice}`}>
                {fato.descricao}
                {fato.motivo ? `. Motivo: ${fato.motivo}` : ""}
                <small>
                  {[fato.responsavel, formatDateTime(fato.data)].filter(Boolean).join(" · ")}
                </small>
              </li>
            ))}
          </Historico>
        )}
      </Corpo>
    </Modal>
  );
}
