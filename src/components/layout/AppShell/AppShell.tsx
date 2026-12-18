"use client";

import { ReactNode, useCallback, useState } from "react";
import { BottomNav } from "@/components/layout/BottomNav";
import { SideNav } from "@/components/layout/SideNav";
import { Header } from "@/components/layout/Header";
import { PaletaComandos } from "@/components/layout/PaletaComandos";
import { OnboardingProvider } from "@/components/onboarding";
import { useModelos } from "@/components/veiculos/useModelos";
import { VeiculoModaisProvider } from "@/components/veiculos/VeiculoModais";
import { Layout, Main } from "./AppShell.styles";

export interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  // Carrega a lista de modelos ao abrir o sistema; os campos de modelo reaproveitam o cache.
  useModelos();
  const [paletaAberta, setPaletaAberta] = useState(false);
  const abrirPaleta = useCallback(() => setPaletaAberta(true), []);
  const fecharPaleta = useCallback(() => setPaletaAberta(false), []);

  return (
    <VeiculoModaisProvider>
      <OnboardingProvider>
        <Layout>
          <Header onAbrirBusca={abrirPaleta} />
          <Main>{children}</Main>
          <BottomNav />
          <SideNav />
          <PaletaComandos aberta={paletaAberta} onAbrir={abrirPaleta} onFechar={fecharPaleta} />
        </Layout>
      </OnboardingProvider>
    </VeiculoModaisProvider>
  );
}
