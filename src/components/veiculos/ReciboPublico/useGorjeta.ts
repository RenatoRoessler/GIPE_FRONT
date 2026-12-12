"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api/errors";
import { escolherGorjeta } from "@/lib/api/services/gorjeta";
import type { PagamentoPixPedido } from "@/types/veiculo";

export type TelaGorjeta = "recibo" | "pix";

// "indisponivel": o back recusou (gorjeta desligada, prazo encerrado, Pix que o provedor não gerou); "limite": muitas
// consultas; "sem-conta": a empresa não tem conta de recebimento conectada (não é falha); "falha": rede ou servidor.
export type ErroGorjeta = "indisponivel" | "limite" | "sem-conta" | "falha";

export interface GorjetaEmAndamento {
  tela: TelaGorjeta;
  // O Pix fica só em memória: o copia e cola não vai para cache, URL nem armazenamento.
  pedido: PagamentoPixPedido | null;
  gerando: boolean;
  erro: ErroGorjeta | null;
  // Escolhe o valor (ou retoma o mesmo, que devolve o mesmo Pix) e abre a tela do Pix.
  escolher: (valor: number) => void;
  voltar: () => void;
  limparErro: () => void;
}

function classificar(error: unknown): ErroGorjeta {
  if (error instanceof ApiError) {
    if (error.kind === "validation") return "indisponivel";
    if (error.kind === "rate_limited") return "limite";
  }
  return "falha";
}

// Estado da gorjeta no recibo. A tela do Pix ganha uma entrada no histórico para o botão voltar do navegador retornar ao recibo.
export function useGorjeta(token: string): GorjetaEmAndamento {
  const queryClient = useQueryClient();
  const [tela, setTela] = useState<TelaGorjeta>("recibo");
  const [pedido, setPedido] = useState<PagamentoPixPedido | null>(null);
  const [erro, setErro] = useState<ErroGorjeta | null>(null);
  const entradaNoHistorico = useRef(false);

  useEffect(() => {
    function aoVoltar() {
      entradaNoHistorico.current = false;
      setTela("recibo");
    }
    window.addEventListener("popstate", aoVoltar);
    return () => window.removeEventListener("popstate", aoVoltar);
  }, []);

  const mutation = useMutation({
    mutationFn: (valor: number) => escolherGorjeta(token, valor),
    onSuccess: ({ pedido: novo }) => {
      // A gorjeta passou a existir: o recibo mostra o novo estado ao ser relido.
      void queryClient.invalidateQueries({ queryKey: ["recibo", token] });
      if (!novo) {
        setPedido(null);
        setErro("sem-conta");
        return;
      }
      setPedido(novo);
      setErro(null);
      if (!entradaNoHistorico.current) {
        window.history.pushState(null, "", window.location.href);
        entradaNoHistorico.current = true;
      }
      setTela("pix");
    },
    onError: (error) => {
      if (error instanceof ApiError && error.kind === "not_found") {
        // O recibo deixou de existir: a página mostra "não encontrado" ao refazer a consulta.
        void queryClient.invalidateQueries({ queryKey: ["recibo", token] });
      }
      setErro(classificar(error));
    },
  });

  const { mutate, isPending } = mutation;
  const escolher = useCallback(
    (valor: number) => {
      if (isPending) {
        return;
      }
      setErro(null);
      mutate(valor);
    },
    [isPending, mutate],
  );

  const voltar = useCallback(() => {
    if (entradaNoHistorico.current) {
      window.history.back();
    } else {
      setTela("recibo");
    }
  }, []);

  const limparErro = useCallback(() => setErro(null), []);

  return { tela, pedido, gerando: isPending, erro, escolher, voltar, limparErro };
}
