"use client";

import { useEffect, useState } from "react";

// Quanto se rola para baixo (ou para cima) antes de o cabeçalho reagir: evita tremer com a rolagem inercial.
const LIMIAR = 8;
// Perto do topo o cabeçalho fica sempre à vista.
const TOPO = 72;

// Cabeçalho que sai da frente ao rolar para baixo e volta ao rolar para cima: no celular devolve ~64px à tela, o que pesa
// em paisagem. Só age quando `ativo`; desativado, o cabeçalho fica sempre à vista.
export function useCabecalhoRecolhido(ativo: boolean): boolean {
  const [recolhido, setRecolhido] = useState(false);

  useEffect(() => {
    if (!ativo) {
      return;
    }
    let ultimo = window.scrollY;
    let quadro = 0;

    function medir() {
      quadro = 0;
      const atual = window.scrollY;
      if (atual <= TOPO) {
        setRecolhido(false);
      } else if (atual - ultimo > LIMIAR) {
        setRecolhido(true);
      } else if (ultimo - atual > LIMIAR) {
        setRecolhido(false);
      } else {
        return;
      }
      ultimo = atual;
    }

    function aoRolar() {
      if (quadro === 0) {
        quadro = window.requestAnimationFrame(medir);
      }
    }

    window.addEventListener("scroll", aoRolar, { passive: true });
    return () => {
      window.removeEventListener("scroll", aoRolar);
      if (quadro !== 0) {
        window.cancelAnimationFrame(quadro);
      }
      setRecolhido(false);
    };
  }, [ativo]);

  return ativo && recolhido;
}
