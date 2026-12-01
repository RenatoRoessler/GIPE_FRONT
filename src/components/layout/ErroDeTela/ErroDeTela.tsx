"use client";

import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { Link } from "@/components/ui/Link";
import { Text } from "@/components/ui/Text";
import { Acoes, Titulo, Wrapper } from "./ErroDeTela.styles";

export interface ErroDeTelaProps {
  onTentarNovamente: () => void;
}

// Fallback de um erro inesperado ao desenhar uma tela: o menu continua de pé e a pessoa pode tentar de novo ou voltar ao início.
export function ErroDeTela({ onTentarNovamente }: ErroDeTelaProps) {
  const tituloRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    tituloRef.current?.focus();
  }, []);

  return (
    <Wrapper role="alert">
      <Titulo ref={tituloRef} tabIndex={-1}>
        Algo deu errado nesta tela
      </Titulo>
      <Text variant="muted">Não foi possível mostrar esta tela. Tente novamente; se o problema continuar, volte ao início e avise o suporte.</Text>
      <Acoes>
        <Button type="button" onClick={onTentarNovamente}>
          Tentar novamente
        </Button>
        <Link href="/">Ir para o início</Link>
      </Acoes>
    </Wrapper>
  );
}
