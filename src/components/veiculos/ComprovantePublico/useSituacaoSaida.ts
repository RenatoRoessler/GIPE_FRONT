"use client";

import { useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api/errors";
import { consultarSituacaoComprovante } from "@/lib/api/services/patio";
import { desfechoDaSituacao, estaOcioso, intervaloDaSituacao, type Desfecho } from "./situacaoSaida";

export interface OpcoesSituacaoSaida {
  // Só consulta com a tela do comprovante carregada.
  ativo: boolean;
  // O Pix antecipado foi confirmado: a saída está perto, volta ao ritmo rápido.
  pixConfirmado: boolean;
}

const EVENTOS_DE_INTERACAO = ["pointerdown", "touchstart", "scroll", "keydown"] as const;

// Descobre sozinho que o veículo saiu. Um laço de setTimeout encadeado (o ritmo muda por fase e por evento, o que um
// intervalo fixo não expressa): para com a aba oculta e depois de 10 min sem interação, e nada sobra depois de desmontar.
// Falhas (inclusive limite de consultas) são ignoradas: tenta de novo na próxima rodada. Ticket não encontrado encerra.
export function useSituacaoSaida(token: string, { ativo, pixConfirmado }: OpcoesSituacaoSaida): { desfecho: Desfecho | null } {
  const [desfecho, setDesfecho] = useState<Desfecho | null>(null);
  const reiniciarRitmo = useRef<(() => void) | null>(null);
  const pixAnterior = useRef(pixConfirmado);

  useEffect(() => {
    if (!ativo) {
      return;
    }

    let cancelado = false;
    let terminal = false;
    let ocioso = false;
    let geracao = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let inicioRitmo = Date.now();
    let ultimaInteracao = Date.now();

    function limparTimer() {
      clearTimeout(timer);
      timer = undefined;
    }

    function agendar() {
      limparTimer();
      if (cancelado || terminal || document.hidden) {
        return;
      }
      if (estaOcioso(Date.now(), ultimaInteracao)) {
        ocioso = true;
        return;
      }
      timer = setTimeout(() => void consultar(), intervaloDaSituacao(Date.now() - inicioRitmo));
    }

    async function consultar() {
      limparTimer();
      const minha = ++geracao;
      try {
        const resposta = await consultarSituacaoComprovante(token);
        if (cancelado || terminal || minha !== geracao) {
          return;
        }
        const encontrado = desfechoDaSituacao(resposta);
        if (encontrado) {
          terminal = true;
          setDesfecho(encontrado);
          return;
        }
      } catch (error) {
        if (cancelado || minha !== geracao) {
          return;
        }
        if (error instanceof ApiError && error.kind === "not_found") {
          terminal = true;
          return;
        }
      }
      agendar();
    }

    // Consulta na hora e recomeça no ritmo mais rápido.
    function iniciarRitmo() {
      if (cancelado || terminal) {
        return;
      }
      ocioso = false;
      inicioRitmo = Date.now();
      void consultar();
    }

    function aoMudarVisibilidade() {
      if (document.hidden) {
        limparTimer();
      } else {
        iniciarRitmo();
      }
    }

    function aoInteragir() {
      ultimaInteracao = Date.now();
      if (ocioso && !document.hidden) {
        iniciarRitmo();
      }
    }

    reiniciarRitmo.current = () => {
      if (!document.hidden) {
        iniciarRitmo();
      }
    };
    document.addEventListener("visibilitychange", aoMudarVisibilidade);
    for (const evento of EVENTOS_DE_INTERACAO) {
      window.addEventListener(evento, aoInteragir, { passive: true });
    }
    if (!document.hidden) {
      iniciarRitmo();
    }

    return () => {
      cancelado = true;
      limparTimer();
      reiniciarRitmo.current = null;
      document.removeEventListener("visibilitychange", aoMudarVisibilidade);
      for (const evento of EVENTOS_DE_INTERACAO) {
        window.removeEventListener(evento, aoInteragir);
      }
    };
  }, [token, ativo]);

  useEffect(() => {
    if (pixConfirmado && !pixAnterior.current) {
      reiniciarRitmo.current?.();
    }
    pixAnterior.current = pixConfirmado;
  }, [pixConfirmado]);

  return { desfecho };
}
