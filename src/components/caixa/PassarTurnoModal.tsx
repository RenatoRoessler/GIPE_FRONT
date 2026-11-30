"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useCurrentUser } from "@/contexts/CurrentUserContext";
import { listTurnos, passarTurno } from "@/lib/api/services/caixa";
import type { Turno } from "@/types/caixa";
import type { CaixaModalProps } from "./AbrirCaixaModal";
import { ConferenciaTurno } from "./ConferenciaTurno";
import { ResumoFechamento } from "./ResumoFechamento";
import { CAIXA_KEY } from "./useCaixa";

export function PassarTurnoModal({ turno, onClose, onSuccess }: CaixaModalProps & { turno: Turno }) {
  const queryClient = useQueryClient();
  const { user } = useCurrentUser();

  // Turno que acabou de ser encerrado, como a API o devolve na lista (com informado e diferença por forma).
  const [encerrado, setEncerrado] = useState<Turno | null>(null);

  const mutation = useMutation({
    mutationFn: passarTurno,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: CAIXA_KEY });
      onSuccess("Turno passado.");
      // A passagem não devolve o resumo: busca o turno encerrado na lista. Se não achar, fecha como antes.
      try {
        const turnos = await listTurnos();
        const fechado = turnos.find((item) => item.turnoId === turno.turnoId && item.dataHoraFim !== null);
        if (fechado) {
          setEncerrado(fechado);
          return;
        }
      } catch {
        // O resumo é um complemento: a passagem já foi feita.
      }
      onClose();
    },
  });

  if (encerrado) {
    return <ResumoFechamento tipo="passagem" turno={encerrado} novoResponsavel={user?.name ?? null} onConcluir={onClose} />;
  }

  return (
    <ConferenciaTurno
      tipo="passagem"
      titulo="Assumir turno"
      contextoPrefixo="Recebendo de"
      turno={turno}
      rotuloConfirmar="Confirmar"
      rotuloEnviando="Passando..."
      pending={mutation.isPending}
      error={mutation.isError ? mutation.error.message : undefined}
      onConfirmar={(payload) => mutation.mutate(payload)}
      onClose={onClose}
    />
  );
}
