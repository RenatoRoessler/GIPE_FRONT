"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { EVENTO_SESSAO_ENCERRADA, LOGIN_MENSALISTA } from "@/lib/api/clientMensalista";
import { temSessao } from "@/lib/mensalistaSessao";
import { Conteudo } from "./Area.styles";
import { Carregando } from "./comum";
import { NavCliente } from "./NavCliente";

const semAssinatura = () => () => {};

// A sessão fica no navegador, então a guarda é no cliente; os dados são protegidos pela API.
export function AreaAutenticada({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  // No servidor (null) ainda não se sabe se há sessão.
  const logado = useSyncExternalStore<boolean | null>(semAssinatura, temSessao, () => null);

  useEffect(() => {
    const encerrar = () => {
      queryClient.clear();
      router.replace(LOGIN_MENSALISTA);
    };
    if (logado === false) encerrar();
    window.addEventListener(EVENTO_SESSAO_ENCERRADA, encerrar);
    return () => window.removeEventListener(EVENTO_SESSAO_ENCERRADA, encerrar);
  }, [logado, queryClient, router]);

  if (!logado) {
    return (
      <Conteudo $largo>
        <Carregando />
      </Conteudo>
    );
  }
  return (
    <>
      <NavCliente />
      <Conteudo $largo>{children}</Conteudo>
    </>
  );
}
