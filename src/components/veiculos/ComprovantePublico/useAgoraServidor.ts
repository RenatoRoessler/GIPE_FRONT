"use client";

import { useEffect, useState } from "react";

// "Agora" do servidor em milissegundos, atualizado no intervalo pedido. Sempre calculado pela hora do aparelho mais a
// diferença para o servidor, nunca por um contador acumulado: ao voltar de uma aba em segundo plano, o valor já sai certo.
export function useAgoraServidor(diferencaMs: number, intervaloMs: number): number {
  const [agora, setAgora] = useState(() => Date.now() + diferencaMs);

  useEffect(() => {
    const atualizar = () => setAgora(Date.now() + diferencaMs);
    const primeiro = setTimeout(atualizar, 0);
    const intervalo = setInterval(atualizar, intervaloMs);
    const aoVoltar = () => {
      if (document.visibilityState === "visible") {
        atualizar();
      }
    };
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      clearTimeout(primeiro);
      clearInterval(intervalo);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [diferencaMs, intervaloMs]);

  return agora;
}
