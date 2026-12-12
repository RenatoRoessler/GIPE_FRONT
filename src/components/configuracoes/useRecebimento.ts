"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { getConfiguracao, updateConfiguracao } from "@/lib/api/services/configuracao";
import { desconectar, getConexao, iniciarConexao } from "@/lib/api/services/recebimento";
import { irParaExterno } from "@/lib/irParaExterno";
import type { Provedor } from "@/types/recebimento";
import { CONFIGURACAO_QUERY_KEY } from "./useConfiguracao";

export const CONEXAO_QUERY_KEY = ["recebimento", "conexao"] as const;

// `habilitada` falso (perfil sem a área de recebimento) não consulta a API: ela responderia 403.
export function useConexao(habilitada = true) {
  // Sempre relê ao abrir: a conexão muda fora do app, no provedor.
  return useQuery({ queryKey: CONEXAO_QUERY_KEY, queryFn: getConexao, enabled: habilitada, refetchOnMount: "always", refetchOnWindowFocus: false });
}

export function useIniciarConexao() {
  const mutation = useMutation({ mutationFn: (provedor: Provedor) => iniciarConexao(provedor), onSuccess: irParaExterno });
  const { reset } = mutation;

  // Voltar do provedor pelo "voltar" do navegador restaura a página como estava: libera o botão.
  useEffect(() => {
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, [reset]);

  return mutation;
}

// Liga o recebimento digital. Relê antes de gravar, porque o PUT substitui a configuração inteira.
export function useLigarRecebimento() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const atual = await getConfiguracao();
      if (!atual.recebimentoDigital) {
        await updateConfiguracao({ ...atual, recebimentoDigital: true });
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: CONFIGURACAO_QUERY_KEY }),
  });
}

// Desliga o recebimento digital antes de remover a conta: uma falha no meio nunca deixa o Pix ligado sem conta.
export function useDesconectar() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const atual = await getConfiguracao();
      if (atual.recebimentoDigital) {
        await updateConfiguracao({ ...atual, recebimentoDigital: false });
      }
      await desconectar();
    },
    // Também na falha: a configuração pode ter sido desligada antes do erro.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: CONFIGURACAO_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: CONEXAO_QUERY_KEY }),
      ]),
  });
}
