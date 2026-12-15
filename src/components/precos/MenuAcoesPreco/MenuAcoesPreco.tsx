"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Botao, Item, Lista, Raiz } from "./MenuAcoesPreco.styles";

export interface MenuAcoesPrecoProps {
  onDuplicar: () => void;
  // Só tabelas vigentes podem ser encerradas.
  onEncerrar?: () => void;
}

// Botão "⋯" que abre a lista de ações da tabela. Fecha com Esc, com toque fora ou ao escolher uma ação.
export function MenuAcoesPreco({ onDuplicar, onEncerrar }: Readonly<MenuAcoesPrecoProps>) {
  const [aberto, setAberto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const listaId = useId();

  useEffect(() => {
    if (!aberto) {
      return;
    }
    function fora(event: PointerEvent) {
      if (!raiz.current?.contains(event.target as Node)) {
        setAberto(false);
      }
    }
    function teclar(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setAberto(false);
        botao.current?.focus();
      }
    }
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", teclar);
    return () => {
      document.removeEventListener("pointerdown", fora);
      document.removeEventListener("keydown", teclar);
    };
  }, [aberto]);

  function escolher(acao: () => void) {
    setAberto(false);
    acao();
  }

  return (
    <Raiz ref={raiz}>
      <Botao ref={botao} type="button" aria-label="Mais ações" aria-expanded={aberto} aria-controls={aberto ? listaId : undefined} onClick={() => setAberto(!aberto)}>
        <span aria-hidden="true">⋯</span>
      </Botao>
      {aberto && (
        <Lista id={listaId}>
          <Item type="button" onClick={() => escolher(onDuplicar)}>
            Duplicar
          </Item>
          {onEncerrar && (
            <Item type="button" $perigo onClick={() => escolher(onEncerrar)}>
              Encerrar vigência
            </Item>
          )}
        </Lista>
      )}
    </Raiz>
  );
}
