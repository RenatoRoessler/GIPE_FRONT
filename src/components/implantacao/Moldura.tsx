"use client";

import type { ReactNode } from "react";
import { Link } from "@/components/ui/Link";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Text } from "@/components/ui/Text";
import { Barra, Grupo, Tela, Topo } from "./Implantacao.styles";

export const TOTAL_PASSOS = 5;

export interface MolduraProps {
  passo: number;
  voltarPara: string;
  opcional?: boolean;
  titulo: string;
  apoio: string;
  children: ReactNode;
}

export function Moldura({ passo, voltarPara, opcional, titulo, apoio, children }: MolduraProps) {
  return (
    <Tela>
      <Topo>
        <Link href={voltarPara}>Voltar</Link>
        <Text variant="muted">
          PASSO {passo} DE {TOTAL_PASSOS}{opcional ? " · OPCIONAL" : ""}
        </Text>
        <Barra>
          <ProgressBar value={passo} max={TOTAL_PASSOS} aria-label="Progresso do primeiro acesso" />
        </Barra>
      </Topo>
      <Grupo>
        <Text variant="heading" as="h1">
          {titulo}
        </Text>
        <Text variant="muted">{apoio}</Text>
      </Grupo>
      {children}
    </Tela>
  );
}
