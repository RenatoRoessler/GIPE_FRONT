"use client";

import type { ReactNode } from "react";
import { Logo } from "@/components/ui/Logo";
import { Rodape, Topo, Troca } from "./Acesso.styles";
import { Conteudo, Legenda } from "./Area.styles";
import { ProvedorMensalista } from "./ProvedorMensalista";

export interface MolduraLoginProps {
  titulo: string;
  // Texto e ação do link discreto que leva à outra entrada (equipe ou mensalista).
  troca?: { texto: string; onTrocar: () => void };
  children: ReactNode;
}

// Login como no protótipo da área do mensalista (tema claro, sem cartão), usado pela equipe e pelo mensalista.
export function MolduraLogin({ titulo, troca, children }: MolduraLoginProps) {
  return (
    <ProvedorMensalista>
      <Conteudo>
        <Topo>
          <Logo size={34} animated />
          <Legenda as="h1">{titulo}</Legenda>
        </Topo>
        {children}
        {troca && (
          <Rodape>
            <Troca type="button" onClick={troca.onTrocar}>
              {troca.texto}
            </Troca>
          </Rodape>
        )}
      </Conteudo>
    </ProvedorMensalista>
  );
}
