"use client";

import { useRouter } from "next/navigation";
import { Fragment, useEffect, useId, useState, type KeyboardEvent } from "react";
import { usePatio } from "@/components/patio/usePatio";
import { Modal } from "@/components/ui/Modal";
import { useVeiculoModais } from "@/components/veiculos/VeiculoModais";
import { useCurrentUser } from "@/contexts/CurrentUserContext";
import { AREA, podeAcessar } from "@/lib/permissoes";
import { montarItens, type ItemPaleta } from "./itens";
import { Apoio, Campo, Dica, Grupo, Lista, Opcao, Vazio } from "./PaletaComandos.styles";

export interface PaletaComandosProps {
  aberta: boolean;
  onAbrir: () => void;
  onFechar: () => void;
}

// Ctrl+K (ou Cmd+K) em qualquer tela: ir a uma tela, abrir Entrada ou Saída e achar um veículo do pátio pela placa.
export function PaletaComandos({ aberta, onAbrir, onFechar }: PaletaComandosProps) {
  const router = useRouter();
  const { user } = useCurrentUser();
  const { abrirEntrada, abrirSaida } = useVeiculoModais();

  useEffect(() => {
    function aoTeclar(evento: globalThis.KeyboardEvent) {
      if ((evento.ctrlKey || evento.metaKey) && !evento.altKey && !evento.shiftKey && evento.key.toLowerCase() === "k") {
        evento.preventDefault();
        if (aberta) {
          onFechar();
        } else {
          onAbrir();
        }
      }
    }
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [aberta, onAbrir, onFechar]);

  function executar(item: ItemPaleta) {
    onFechar();
    if (item.acao.tipo === "entrada") {
      abrirEntrada();
    } else if (item.acao.tipo === "saida") {
      abrirSaida();
    } else {
      router.push(item.acao.href);
    }
  }

  if (!aberta) {
    return null;
  }
  return <Conteudo perfil={user?.perfil} onFechar={onFechar} onEscolher={executar} comPatio={podeAcessar(user?.perfil, AREA.Patio)} />;
}

interface ConteudoProps {
  perfil: Parameters<typeof montarItens>[0];
  comPatio: boolean;
  onFechar: () => void;
  onEscolher: (item: ItemPaleta) => void;
}

// Montado só com a paleta aberta: a busca e a seleção recomeçam a cada abertura, e o pátio só é consultado então.
function Conteudo({ perfil, comPatio, onFechar, onEscolher }: ConteudoProps) {
  const listaId = useId();
  const [busca, setBusca] = useState("");
  const [ativo, setAtivo] = useState(0);
  const patio = usePatio({ enabled: comPatio });
  const itens = montarItens(perfil, busca, patio.data ?? []);
  const indiceAtivo = Math.min(ativo, Math.max(itens.length - 1, 0));

  function aoTeclar(evento: KeyboardEvent<HTMLInputElement>) {
    if (evento.key === "ArrowDown") {
      evento.preventDefault();
      setAtivo((indiceAtivo + 1) % Math.max(itens.length, 1));
    } else if (evento.key === "ArrowUp") {
      evento.preventDefault();
      setAtivo((indiceAtivo - 1 + itens.length) % Math.max(itens.length, 1));
    } else if (evento.key === "Enter" && itens[indiceAtivo]) {
      evento.preventDefault();
      onEscolher(itens[indiceAtivo]);
    }
  }

  return (
    <Modal open title="Buscar ou ir para" onClose={onFechar} size="md" fullScreenOnMobile={false} footer={<Dica>↑ ↓ para escolher · Enter para abrir · Esc para fechar</Dica>}>
      <Campo
        data-autofocus
        type="text"
        role="combobox"
        aria-label="Buscar ou ir para"
        aria-expanded="true"
        aria-controls={listaId}
        aria-activedescendant={itens[indiceAtivo] ? `${listaId}-${itens[indiceAtivo].id}` : undefined}
        aria-autocomplete="list"
        placeholder="Tela, ação ou placa"
        autoComplete="off"
        spellCheck={false}
        value={busca}
        onChange={(evento) => {
          setBusca(evento.target.value);
          setAtivo(0);
        }}
        onKeyDown={aoTeclar}
      />
      {itens.length === 0 ? (
        <Vazio role="status">Nada encontrado para “{busca}”.</Vazio>
      ) : (
        <Lista id={listaId} role="listbox" aria-label="Resultados">
          {itens.map((item, indice) => {
            const novoGrupo = indice === 0 || itens[indice - 1].grupo !== item.grupo;
            return (
              <Fragment key={item.id}>
                {novoGrupo && <Grupo role="presentation">{item.grupo}</Grupo>}
                <Opcao
                  id={`${listaId}-${item.id}`}
                  role="option"
                  aria-selected={indice === indiceAtivo}
                  $ativa={indice === indiceAtivo}
                  onMouseMove={() => setAtivo(indice)}
                  onClick={() => onEscolher(item)}
                >
                  <span>{item.rotulo}</span>
                  {item.apoio && <Apoio>{item.apoio}</Apoio>}
                </Opcao>
              </Fragment>
            );
          })}
        </Lista>
      )}
    </Modal>
  );
}
