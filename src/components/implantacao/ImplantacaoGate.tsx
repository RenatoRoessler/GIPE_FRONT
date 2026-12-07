"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useCurrentUser } from "@/contexts/CurrentUserContext";
import { implantacaoAdiada, retornoParaImplantacao } from "@/lib/implantacao";
import { AREA, podeAcessar } from "@/lib/permissoes";
import { useTemTabela } from "./useTemTabela";

// Estacionamento sem tabela de preços leva o Administrador ao primeiro acesso guiado. Falha na consulta não redireciona.
export function ImplantacaoGate() {
  const router = useRouter();
  const { user } = useCurrentUser();
  const { data: temTabela } = useTemTabela(podeAcessar(user?.perfil, AREA.Implantacao));

  useEffect(() => {
    if (temTabela !== false || implantacaoAdiada()) return;
    router.replace(retornoParaImplantacao(window.location.search) ?? "/implantacao");
  }, [temTabela, router]);

  return null;
}
