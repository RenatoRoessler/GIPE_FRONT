import type { Onboarding } from "@/types/onboarding";
import { api } from "../client";

// A pessoa é identificada pelo token. Só `visualizado` e `implantacao` decidem: qualquer outra coisa conta como "ainda não visto" e "sem implantação".
export async function getOnboarding(): Promise<Onboarding> {
  const { data } = await api.get<Record<string, unknown> | null>("/Onboarding");
  return {
    visualizado: data?.visualizado === true,
    dataVisualizacao: typeof data?.dataVisualizacao === "string" ? data.dataVisualizacao : null,
    implantacao: data?.implantacao === true,
  };
}

// Não há como desfazer: o back só aceita marcar como visualizado.
export async function marcarOnboardingVisualizado(): Promise<void> {
  await api.put("/Onboarding", { visualizado: true });
}

// O back liga `implantacao` no cadastro; ao concluir o primeiro acesso guiado o front desliga.
export async function concluirImplantacao(): Promise<void> {
  await api.put("/Onboarding", { implantacao: false });
}
