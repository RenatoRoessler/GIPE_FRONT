"use client";

import { useId, useState } from "react";
import styled from "styled-components";
import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";
import { NOTA_MOTIVO_MAX, desfazerSchema } from "@/lib/schemas/notaFiscal";
import type { NotaFiscal } from "@/types/notaFiscal";
import { ResumoPedido } from "../ResumoPedido";
import { useDesfazerLancamento } from "../useNotas";

const Formulario = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space[3]}px;

  p {
    margin: 0;
  }
`;

export interface DesfazerLancamentoModalProps {
  nota: NotaFiscal;
  onClose: () => void;
  // Chamado depois que o back aceitou.
  onDesfeito: (nota: NotaFiscal) => void;
}

export function DesfazerLancamentoModal({ nota, onClose, onDesfeito }: DesfazerLancamentoModalProps) {
  const formId = useId();
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState<string | undefined>();
  const mutation = useDesfazerLancamento();
  const enviando = mutation.isPending;

  async function enviar(event: React.FormEvent) {
    event.preventDefault();
    const result = desfazerSchema.safeParse({ motivo });
    if (!result.success) {
      setErro(result.error.issues[0].message);
      return;
    }
    setErro(undefined);
    if (nota.notaFiscalId === null) return;
    try {
      await mutation.mutateAsync({ id: nota.notaFiscalId, motivo: result.data.motivo });
      onDesfeito(nota);
    } catch {
      // A mensagem aparece pelo estado da mutation.
    }
  }

  return (
    <Modal
      open
      title="Desfazer o lançamento?"
      onClose={enviando ? () => {} : onClose}
      closeOnBackdrop={false}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose} disabled={enviando}>
            Voltar
          </Button>
          <Button type="submit" form={formId} disabled={enviando}>
            {enviando ? "Enviando…" : "Desfazer lançamento"}
          </Button>
        </>
      }
    >
      {mutation.isError && <ErrorBanner role="alert">{mutation.error.message}</ErrorBanner>}
      <Formulario id={formId} noValidate onSubmit={(event) => void enviar(event)}>
        <ResumoPedido nota={nota} />
        <p>
          A nota nº {nota.numeroNfse ?? "—"} volta para Pendentes e o histórico é mantido. Isso não cancela a nota no portal da prefeitura.
        </p>
        <Textarea label="Motivo" value={motivo} onChange={(event) => setMotivo(event.target.value)} error={erro} limite={NOTA_MOTIVO_MAX} autoFocus disabled={enviando} />
      </Formulario>
    </Modal>
  );
}
