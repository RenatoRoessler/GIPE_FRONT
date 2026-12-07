import { ReactNode } from "react";
import { ImplantacaoGate } from "@/components/implantacao/ImplantacaoGate";
import { AppShell } from "@/components/layout/AppShell";
import { TecladoProvider } from "@/components/teclado";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <TecladoProvider>
      <ImplantacaoGate />
      <AppShell>{children}</AppShell>
    </TecladoProvider>
  );
}
