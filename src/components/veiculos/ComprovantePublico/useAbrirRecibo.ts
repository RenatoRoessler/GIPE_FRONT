"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { caminhoDoRecibo } from "./situacaoSaida";

// Leva o cliente ao recibo do ticket, o mesmo aberto pelo QR do recibo. Troca a entrada do histórico (replace), então o
// "voltar" do celular não retorna ao comprovante. `liberarHistorico` desfaz antes uma entrada extra da tela do Pix, que
// de outro modo ficaria entre o recibo e a página anterior. Sem `tokenRecibo` não faz nada; navega uma única vez.
export function useAbrirRecibo(tokenRecibo: string | null, liberarHistorico?: () => Promise<void>): void {
  const router = useRouter();
  // Refs: a navegação depende só do código do recibo, não da identidade das funções a cada render.
  const substituir = useRef(router.replace);
  const liberar = useRef(liberarHistorico);
  useEffect(() => {
    substituir.current = router.replace;
    liberar.current = liberarHistorico;
  });

  useEffect(() => {
    if (!tokenRecibo) {
      return;
    }
    let cancelado = false;
    void (liberar.current?.() ?? Promise.resolve()).then(() => {
      if (!cancelado) {
        substituir.current(caminhoDoRecibo(tokenRecibo));
      }
    });
    return () => {
      cancelado = true;
    };
  }, [tokenRecibo]);
}
