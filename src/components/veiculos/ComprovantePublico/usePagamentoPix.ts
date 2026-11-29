"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api/errors";
import { solicitarPagamentoPix } from "@/lib/api/services/patio";
import type { PagamentoPixPedido } from "@/types/veiculo";
import type { TelaPagamento } from "./pagamentoPix";

// "indisponivel": o back recusou gerar o Pix (recebimento desligado, conta desconectada); "falha": rede, servidor ou limite.
export type ErroPix = "indisponivel" | "falha";

export interface PagamentoPix {
  // Tela que o cliente abriu; `null` até ele escolher uma (ver `telaEfetiva`).
  escolhida: TelaPagamento | null;
  pedido: PagamentoPixPedido | null;
  gerando: boolean;
  erro: ErroPix | null;
  // Gera o Pix (ou recupera o mesmo, se ainda válido) e abre a tela de pagamento.
  gerarPix: () => void;
  voltar: () => void;
  verTicket: () => void;
  // Desfaz a entrada de histórico da tela do Pix (se existir), para quem sai da página por `replace` não deixar o
  // comprovante um passo atrás. Resolve quando o navegador voltou ou, no máximo, após `ESPERA_HISTORICO_MS`.
  liberarHistorico: () => Promise<void>;
}

const ESPERA_HISTORICO_MS = 500;

function classificar(error: unknown): ErroPix {
  return error instanceof ApiError && (error.kind === "validation" || error.kind === "forbidden") ? "indisponivel" : "falha";
}

// Estado do pagamento por Pix no comprovante: o pedido fica só em memória (o copia e cola não vai para cache, URL nem
// armazenamento), e a tela do Pix ganha uma entrada no histórico para o botão voltar do navegador retornar ao ticket.
export function usePagamentoPix(token: string): PagamentoPix {
  const queryClient = useQueryClient();
  const [escolhida, setEscolhida] = useState<TelaPagamento | null>(null);
  const [pedido, setPedido] = useState<PagamentoPixPedido | null>(null);
  const [erro, setErro] = useState<ErroPix | null>(null);
  const entradaNoHistorico = useRef(false);

  useEffect(() => {
    function aoVoltar() {
      entradaNoHistorico.current = false;
      setEscolhida((atual) => (atual === "pix" ? "ticket" : atual));
    }
    window.addEventListener("popstate", aoVoltar);
    return () => window.removeEventListener("popstate", aoVoltar);
  }, []);

  const mutation = useMutation({
    mutationFn: () => solicitarPagamentoPix(token),
    onSuccess: (novo) => {
      setPedido(novo);
      setErro(null);
      if (!entradaNoHistorico.current) {
        window.history.pushState(null, "", window.location.href);
        entradaNoHistorico.current = true;
      }
      setEscolhida("pix");
    },
    onError: (error) => {
      if (error instanceof ApiError && error.kind === "not_found") {
        // O ticket deixou de existir: a página mostra "não encontrado" ao refazer a consulta.
        void queryClient.invalidateQueries({ queryKey: ["comprovante", token] });
      }
      setErro(classificar(error));
    },
  });

  const { mutate, isPending } = mutation;
  const gerarPix = useCallback(() => {
    setErro(null);
    mutate();
  }, [mutate]);

  const voltar = useCallback(() => {
    if (entradaNoHistorico.current) {
      window.history.back();
    } else {
      setEscolhida("ticket");
    }
  }, []);

  const verTicket = useCallback(() => setEscolhida("ticket"), []);

  const liberarHistorico = useCallback(
    () =>
      new Promise<void>((resolver) => {
        if (!entradaNoHistorico.current) {
          resolver();
          return;
        }
        let resolvido = false;
        const concluir = () => {
          if (resolvido) {
            return;
          }
          resolvido = true;
          window.removeEventListener("popstate", concluir);
          clearTimeout(limite);
          resolver();
        };
        // O `popstate` do `useEffect` acima já limpa `entradaNoHistorico` e volta à tela do ticket.
        window.addEventListener("popstate", concluir);
        const limite = setTimeout(concluir, ESPERA_HISTORICO_MS);
        window.history.back();
      }),
    [],
  );

  return { escolhida, pedido, gerando: isPending, erro, gerarPix, voltar, verTicket, liberarHistorico };
}
