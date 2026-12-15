"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { parseFiltroSituacao, parseFiltroTipo, SITUACAO_PADRAO, type FiltroSituacao, type FiltroTipo } from "../filtros";

const BASE_PATH = "/precos";

export type PrecoSalvo = "criado" | "atualizado";

function parsePreco(value: string | null): number | null {
  if (value === null || !/^\d+$/.test(value)) {
    return null;
  }
  const id = Number(value);
  return id >= 1 ? id : null;
}

function parseSalvo(value: string | null): PrecoSalvo | null {
  return value === "criado" || value === "atualizado" ? value : null;
}

interface Partes {
  tipo: FiltroTipo | null;
  situacao: FiltroSituacao;
  preco: number | null;
  salvo: PrecoSalvo | null;
}

// Só o que foge do padrão vai para o endereço: `/precos` limpo significa "lista, vigentes, primeiro tipo".
function montarUrl({ tipo, situacao, preco, salvo }: Partes): string {
  const params = new URLSearchParams();
  if (preco !== null) params.set("preco", String(preco));
  if (tipo !== null) params.set("tipo", tipo);
  if (situacao !== SITUACAO_PADRAO) params.set("situacao", situacao);
  if (salvo) params.set("salvo", salvo);
  const texto = params.toString();
  return texto ? `${BASE_PATH}?${texto}` : BASE_PATH;
}

export interface PrecosUrlState {
  // Tipo pedido no endereço; nulo quando vale o primeiro tipo disponível.
  tipo: FiltroTipo | null;
  situacao: FiltroSituacao;
  // Tabela aberta (vinda do endereço): com ela a tela mostra o detalhe; sem ela, a lista.
  preco: number | null;
  salvo: PrecoSalvo | null;
  setTipo: (value: FiltroTipo) => void;
  setSituacao: (value: FiltroSituacao) => void;
  // Abrir uma tabela cria uma entrada no histórico: o botão Voltar do navegador devolve a lista.
  abrir: (id: number) => void;
  // Abre a tabela sem criar entrada no histórico (ex.: depois de criar uma nova).
  abrirSemHistorico: (id: number) => void;
  voltarParaLista: () => void;
  limparSalvo: () => void;
}

// A navegação da tela vive no endereço (tabela aberta, tipo e situação): recarregar ou compartilhar o link volta ao
// mesmo ponto, e o botão Voltar do navegador funciona no celular.
export function usePrecosUrlState(): PrecosUrlState {
  const router = useRouter();
  const searchParams = useSearchParams();

  const tipo = parseFiltroTipo(searchParams.get("tipo"));
  const situacao = parseFiltroSituacao(searchParams.get("situacao"));
  const preco = parsePreco(searchParams.get("preco"));
  const salvo = parseSalvo(searchParams.get("salvo"));

  const setTipo = useCallback(
    (value: FiltroTipo) => {
      router.replace(montarUrl({ tipo: value, situacao, preco, salvo }), { scroll: false });
    },
    [preco, router, salvo, situacao],
  );

  const setSituacao = useCallback(
    (value: FiltroSituacao) => {
      router.replace(montarUrl({ tipo, situacao: value, preco, salvo }), { scroll: false });
    },
    [preco, router, salvo, tipo],
  );

  const abrir = useCallback(
    (id: number) => {
      router.push(montarUrl({ tipo, situacao, preco: id, salvo: null }), { scroll: false });
    },
    [router, situacao, tipo],
  );

  const abrirSemHistorico = useCallback(
    (id: number) => {
      router.replace(montarUrl({ tipo, situacao, preco: id, salvo }), { scroll: false });
    },
    [router, salvo, situacao, tipo],
  );

  const voltarParaLista = useCallback(() => {
    router.replace(montarUrl({ tipo, situacao, preco: null, salvo: null }), { scroll: false });
  }, [router, situacao, tipo]);

  const limparSalvo = useCallback(() => {
    router.replace(montarUrl({ tipo, situacao, preco, salvo: null }), { scroll: false });
  }, [preco, router, situacao, tipo]);

  return { tipo, situacao, preco, salvo, setTipo, setSituacao, abrir, abrirSemHistorico, voltarParaLista, limparSalvo };
}
