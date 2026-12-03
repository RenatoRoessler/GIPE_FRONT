"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import { useEffect, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { InlineNotice } from "@/components/ui/InlineNotice";
import { Skeleton } from "@/components/ui/Skeleton";
import type { ApiError } from "@/lib/api/errors";
import { Dados, Titulo } from "./Area.styles";

// Ao navegar, o foco vai para o título da tela.
export function TituloTela({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <Titulo ref={ref} tabIndex={-1}>
      {children}
    </Titulo>
  );
}

export function ListaDados({ itens }: { itens: [string, ReactNode][] }) {
  return (
    <Dados>
      {itens.map(([rotulo, valor]) => (
        <div key={rotulo}>
          <dt>{rotulo}</dt>
          <dd>{valor}</dd>
        </div>
      ))}
    </Dados>
  );
}

export function Carregando() {
  return (
    <div role="status" aria-busy="true" aria-label="Carregando">
      <Skeleton height="96px" />
      <Skeleton height="96px" />
    </div>
  );
}

export function Falha({ mensagem, onTentar }: { mensagem: string; onTentar: () => void }) {
  return (
    <>
      <ErrorBanner role="alert">{mensagem}</ErrorBanner>
      <Button type="button" variant="secondary" onClick={onTentar}>
        Tentar novamente
      </Button>
    </>
  );
}

// Carregamento, erro e dados. Se a atualização automática falhar, os dados anteriores continuam na tela.
export function Consulta<T>({ query, children }: { query: UseQueryResult<T, ApiError>; children: (data: T) => ReactNode }) {
  if (query.data === undefined) {
    return query.isError ? <Falha mensagem={query.error.message} onTentar={() => void query.refetch()} /> : <Carregando />;
  }
  return (
    <>
      {query.isError && <InlineNotice>Não foi possível atualizar agora. Mostrando os últimos dados.</InlineNotice>}
      {children(query.data)}
    </>
  );
}
