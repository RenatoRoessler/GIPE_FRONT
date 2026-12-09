"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useOnboarding } from "@/components/onboarding/useOnboarding";
import { useCurrentUser } from "@/contexts/CurrentUserContext";
import { implantacaoAdiada, retornoParaImplantacao } from "@/lib/implantacao";
import { ONBOARDING_AUTOMATICO } from "@/lib/onboardingAutomatico";
import { AREA, podeAcessar } from "@/lib/permissoes";

// Quando o back marca `implantacao`, o Administrador é levado ao primeiro acesso guiado. Falha na consulta não redireciona.
export function ImplantacaoGate() {
  const router = useRouter();
  const { user } = useCurrentUser();
  const { data: onboarding } = useOnboarding();
  const emImplantacao = ONBOARDING_AUTOMATICO && onboarding?.implantacao === true && podeAcessar(user?.perfil, AREA.Implantacao);

  useEffect(() => {
    if (!emImplantacao || implantacaoAdiada()) return;
    router.replace(retornoParaImplantacao(window.location.search) ?? "/implantacao");
  }, [emImplantacao, router]);

  return null;
}
