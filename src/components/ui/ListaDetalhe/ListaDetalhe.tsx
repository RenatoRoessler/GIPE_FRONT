"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { useTheme } from "styled-components";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { Cabecalho, Corpo, Fechar, Grade, Lista, Painel, Rodape, Titulo } from "./ListaDetalhe.styles";

// A partir de `lg` o detalhe abre num painel ao lado da lista; abaixo disso cada tela mantém o seu jeito (página ou modal).
export function useDetalheLateral(): boolean {
  const theme = useTheme();
  return useMediaQuery(`(min-width: ${theme.breakpoints.lg})`);
}

export interface ListaDetalheProps {
  lista: ReactNode;
  // Detalhe aberto; `null` deixa a lista ocupar a largura toda.
  detalhe: ReactNode | null;
}

export function ListaDetalhe({ lista, detalhe }: ListaDetalheProps) {
  const comPainel = detalhe !== null && detalhe !== undefined && detalhe !== false;
  return (
    <Grade $comPainel={comPainel}>
      <Lista>{lista}</Lista>
      {comPainel && detalhe}
    </Grade>
  );
}

export interface PainelDetalheProps {
  titulo: string;
  onFechar: () => void;
  children: ReactNode;
  rodape?: ReactNode;
}

// Painel acoplado ao lado da lista. Tem a anatomia do Modal (título, fechar, corpo, rodapé), mas não bloqueia a lista:
// o foco vai ao painel ao abrir (e ao trocar de item) e Esc o fecha.
export function PainelDetalhe({ titulo, onFechar, children, rodape }: PainelDetalheProps) {
  const tituloId = useId();
  const painelRef = useRef<HTMLElement>(null);

  // Ao abrir ou trocar o item, o leitor de tela anuncia o painel e o teclado começa nele.
  useEffect(() => {
    painelRef.current?.focus({ preventScroll: true });
  }, [titulo]);

  return (
    <Painel
      ref={painelRef}
      tabIndex={-1}
      aria-labelledby={tituloId}
      onKeyDown={(evento) => {
        if (evento.key === "Escape") {
          evento.stopPropagation();
          onFechar();
        }
      }}
    >
      <Cabecalho>
        <Titulo id={tituloId}>{titulo}</Titulo>
        <Fechar type="button" aria-label="Fechar detalhe" onClick={onFechar}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </Fechar>
      </Cabecalho>
      <Corpo>{children}</Corpo>
      {rodape && <Rodape>{rodape}</Rodape>}
    </Painel>
  );
}
