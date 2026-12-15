"use client";

import { useEffect, useRef } from "react";
import type { PrecoView } from "@/types/preco";
import type { UsePrecos } from "./usePrecos";
import type { PrecosUrlState } from "./usePrecosUrlState";

export interface SelecaoPrecos {
  // Tabela aberta no detalhe; nula na lista.
  selecionada: PrecoView | null;
  // O endereço aponta para uma tabela que não está (ou deixou de estar) na carga.
  inexistente: boolean;
}

export function maiorId(precos: PrecoView[]): number | null {
  return precos.length === 0 ? null : Math.max(...precos.map((preco) => preco.rotatividadeId));
}

export function useSelecaoPrecos(estado: Pick<PrecosUrlState, "preco" | "salvo" | "abrirSemHistorico">, precos: UsePrecos): SelecaoPrecos {
  const { preco, salvo, abrirSemHistorico } = estado;
  const pronto = precos.status === "pronto" ? precos : null;
  const concluida = useRef(false);

  // Depois de criar uma tabela o back não devolve o id: assume-se que o maior id é o da recém-criada.
  // Espera a carga terminar de recarregar para não escolher entre dados antigos.
  const todas = pronto?.todas ?? null;
  const atualizando = pronto?.atualizando ?? true;
  useEffect(() => {
    if (salvo !== "criado" || preco !== null || todas === null || atualizando || concluida.current) {
      return;
    }
    const novo = maiorId(todas);
    if (novo !== null) {
      concluida.current = true;
      abrirSemHistorico(novo);
    }
  }, [salvo, preco, todas, atualizando, abrirSemHistorico]);

  if (!pronto || preco === null) {
    return { selecionada: null, inexistente: false };
  }

  const escolhida = pronto.todas.find((item) => item.rotatividadeId === preco) ?? null;
  return { selecionada: escolhida, inexistente: escolhida === null };
}
