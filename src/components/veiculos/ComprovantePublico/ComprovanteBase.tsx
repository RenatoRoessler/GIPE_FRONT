"use client";

import type { ReactNode } from "react";
import { Column, Screen } from "./ComprovantePublico.styles";

// Ícone decorativo de traço (o texto do botão é o nome acessível).
export function ActionIcon({ children }: { children: ReactNode }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export function Page({ children }: { children: ReactNode }) {
  return (
    <Screen>
      <Column>{children}</Column>
    </Screen>
  );
}

// Abre o Google Maps pesquisando pelo endereço do estacionamento.
export function mapsUrl(endereco: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(endereco)}`;
}
