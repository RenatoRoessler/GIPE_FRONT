"use client";

import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/Button";
import type { ToastVariant } from "@/components/ui/Toast";
import type { ApiError } from "@/lib/api/errors";
import { enviarAcessoApp } from "@/lib/api/services/mensalista";

export interface BotaoAcessoAppProps {
  mensalistaId: number;
  onToast: (message: string, variant?: ToastVariant) => void;
}

export function BotaoAcessoApp({ mensalistaId, onToast }: BotaoAcessoAppProps) {
  const envio = useMutation<Awaited<ReturnType<typeof enviarAcessoApp>>, ApiError>({
    mutationFn: () => enviarAcessoApp(mensalistaId),
    onSuccess: ({ email, possuiConta }) =>
      onToast(
        possuiConta
          ? `Aviso enviado para ${email}: o mensalista já tem conta no app.`
          : `Link para criar a senha enviado para ${email}. Vale por 7 dias.`,
      ),
    onError: (error) => onToast(error.message, "error"),
  });
  return (
    <Button type="button" variant="secondary" disabled={envio.isPending} onClick={() => envio.mutate()}>
      {envio.isPending ? "Enviando…" : "Enviar acesso ao app"}
    </Button>
  );
}
