import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ProvedorMensalista } from "@/components/area-mensalista/ProvedorMensalista";

// Dados pessoais e token na URL: fora de buscadores e sem repassar o link a sites externos.
export const metadata: Metadata = {
  title: "Área do mensalista — Murel",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function MensalistaLayout({ children }: { children: ReactNode }) {
  return <ProvedorMensalista>{children}</ProvedorMensalista>;
}
