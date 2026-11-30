"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { fecharCaixa } from "@/lib/api/services/caixa";
import type { Turno } from "@/types/caixa";
import type { CaixaModalProps } from "./AbrirCaixaModal";
import { ConferenciaTurno } from "./ConferenciaTurno";
import { ResumoFechamento } from "./ResumoFechamento";
import { CAIXA_KEY } from "./useCaixa";

// Duas fases: conferência e, depois de fechar, o resumo do turno encerrado.
export function FecharCaixaModal({ turno, onClose, onSuccess }: CaixaModalProps & { turno: Turno }) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: fecharCaixa,
  });

  const resumo = mutation.data;

  // Só atualiza a tela (que passa a "Caixa fechado") quando o resumo é dispensado.
  async function handleConcluir() {
    await queryClient.invalidateQueries({ queryKey: CAIXA_KEY });
    onSuccess("Caixa fechado.");
    onClose();
  }

  if (resumo) {
    return <ResumoFechamento tipo="fechamento" turno={resumo} onConcluir={() => void handleConcluir()} />;
  }

  return (
    <ConferenciaTurno
      tipo="fechamento"
      titulo="Fechar caixa"
      contextoPrefixo="Turno de"
      turno={turno}
      rotuloConfirmar="Fechar caixa"
      rotuloEnviando="Fechando..."
      variantConfirmar="danger"
      pending={mutation.isPending}
      error={mutation.isError ? mutation.error.message : undefined}
      onConfirmar={(payload) => mutation.mutate(payload)}
      onClose={onClose}
    />
  );
}
