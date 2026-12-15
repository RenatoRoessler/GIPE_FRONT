"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { ErroSemPermissao } from "@/components/layout/ErroSemPermissao";
import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { Skeleton } from "@/components/ui/Skeleton";
import { Text } from "@/components/ui/Text";
import { Toast } from "@/components/ui/Toast";
import { AlertaConflito } from "../AlertaConflito";
import { detectarConflitos } from "../conflitos";
import { filtrarPrecos, getRotuloFiltroTipo, resolverTipo, tiposDisponiveis } from "../filtros";
import { FiltrosPrecos } from "../FiltrosPrecos";
import { PrecoCartao } from "../PrecoCartao";
import { PrecoDetalhe } from "../PrecoDetalhe";
import { BarraModulo, EstadoTela, Filtros, Lista, Page, SkeletonLista, Titulo } from "./PrecosCockpit.styles";
import { usePrecos } from "./usePrecos";
import { usePrecosUrlState } from "./usePrecosUrlState";
import { useSelecaoPrecos } from "./useSelecaoPrecos";

export const SAVED_MESSAGES = {
  criado: "Tabela de preço criada.",
  atualizado: "Tabela de preço atualizada.",
} as const;

// Gestão de Preços: a lista de regras (por tipo e situação, com alerta de conflito) e, ao tocar numa, o detalhe com as
// abas Tarifa, Semana, Simular e Info. Qual das duas aparece vem do endereço (`?preco=`).
export function PrecosCockpit() {
  const router = useRouter();
  const url = usePrecosUrlState();
  const precos = usePrecos();
  const selecao = useSelecaoPrecos(url, precos);
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const abertaAntes = useRef(url.preco !== null);

  // Ao voltar do detalhe para a lista, o foco vai para o título (o botão que tinha o foco deixou de existir).
  const emDetalhe = url.preco !== null;
  useEffect(() => {
    if (abertaAntes.current && !emDetalhe) {
      tituloRef.current?.focus();
    }
    abertaAntes.current = emDetalhe;
  }, [emDetalhe]);

  const savedMessage = url.salvo ? SAVED_MESSAGES[url.salvo] : undefined;
  const novaRegra = () => router.push("/precos/novo");

  function renderLista() {
    if (precos.status === "carregando") {
      return (
        <SkeletonLista role="status" aria-label="Carregando preços">
          <Skeleton height="44px" />
          <Skeleton height="112px" />
          <Skeleton height="112px" />
        </SkeletonLista>
      );
    }

    if (precos.status === "erro" && precos.semPermissao) {
      return <ErroSemPermissao />;
    }

    if (precos.status === "erro") {
      return (
        <EstadoTela>
          <ErrorBanner role="alert">Não foi possível carregar os preços. {precos.erro}</ErrorBanner>
          <Button type="button" variant="secondary" onClick={precos.refetch}>
            Tentar novamente
          </Button>
        </EstadoTela>
      );
    }

    if (precos.todas.length === 0) {
      return (
        <EstadoTela>
          <Text variant="muted">Nenhuma tabela de preço cadastrada.</Text>
          <Button type="button" onClick={novaRegra}>
            Nova regra
          </Button>
        </EstadoTela>
      );
    }

    const agora = new Date();
    const tipos = tiposDisponiveis(precos.todas, url.situacao, agora);
    const tipo = resolverTipo(url.tipo, tipos);
    const itens = filtrarPrecos(precos.todas, { tipo, situacao: url.situacao }, agora);
    const { conflitos, diasPorTabela } = detectarConflitos(precos.todas, agora);

    return (
      <>
        <Filtros>
          <FiltrosPrecos tipos={tipos} tipo={tipo} situacao={url.situacao} onTipo={url.setTipo} onSituacao={url.setSituacao} />
        </Filtros>
        <AlertaConflito conflitos={conflitos} precos={precos.todas} />
        {itens.length === 0 ? (
          <Text variant="muted">Nenhuma regra{tipo === null ? "" : ` do tipo ${getRotuloFiltroTipo(tipo)}`} com essa situação.</Text>
        ) : (
          <Lista aria-label="Tabelas de preço">
            {itens.map((item) => (
              <li key={item.rotatividadeId}>
                <PrecoCartao preco={item} agora={agora} diasEmConflito={diasPorTabela.get(item.rotatividadeId)} onAbrir={url.abrir} />
              </li>
            ))}
          </Lista>
        )}
      </>
    );
  }

  function renderDetalhe() {
    if (precos.status === "carregando") {
      return <PrecoDetalhe estado="carregando" />;
    }
    if (precos.status === "erro" && precos.semPermissao) {
      return <ErroSemPermissao />;
    }
    if (precos.status === "erro") {
      return (
        <EstadoTela>
          <ErrorBanner role="alert">Não foi possível carregar a tabela de preço. {precos.erro}</ErrorBanner>
          <Button type="button" variant="secondary" onClick={precos.refetch}>
            Tentar novamente
          </Button>
        </EstadoTela>
      );
    }
    return selecao.selecionada ? (
      <PrecoDetalhe key={selecao.selecionada.rotatividadeId} estado="pronto" preco={selecao.selecionada} onVoltar={url.voltarParaLista} />
    ) : (
      <PrecoDetalhe estado="inexistente" onVoltar={url.voltarParaLista} />
    );
  }

  return (
    <Page>
      {savedMessage && <Toast message={savedMessage} onDismiss={url.limparSalvo} />}
      {emDetalhe ? (
        renderDetalhe()
      ) : (
        <>
          <BarraModulo>
            <Titulo ref={tituloRef} tabIndex={-1}>
              Gestão de Preços
            </Titulo>
            <Button type="button" onClick={novaRegra}>
              + Nova regra
            </Button>
          </BarraModulo>
          {renderLista()}
        </>
      )}
    </Page>
  );
}
