"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useCurrentUser } from "@/contexts/CurrentUserContext";
import { retornoParaImplantacao } from "@/lib/implantacao";
import { telaInicial } from "@/lib/telaInicial";

// Raiz e rotas inexistentes (logado): leva à tela inicial do aparelho. O tamanho da tela só existe no navegador,
// então a escolha é feita aqui e não no servidor.
export function RedirecionarInicio() {
  const router = useRouter();
  const { user, isLoading } = useCurrentUser();

  useEffect(() => {
    if (isLoading) return;
    // A API devolve a autorização da conta de recebimento na raiz do front: o resultado é mostrado em Configurações.
    const { search } = window.location;
    router.replace(retornoParaImplantacao(search) ?? (new URLSearchParams(search).has("recebimento") ? `/configuracoes${search}` : telaInicial(user?.perfil)));
  }, [isLoading, user?.perfil, router]);

  return null;
}
