import type { Metadata } from "next";
import { Suspense } from "react";
import { Implantacao } from "@/components/implantacao/Implantacao";
import { TecladoProvider } from "@/components/teclado";

export const metadata: Metadata = {
  title: "Primeiro acesso — Murel",
};

export default function ImplantacaoPage() {
  return (
    <TecladoProvider>
      {/* useSearchParams (passo atual) exige Suspense. */}
      <Suspense fallback={null}>
        <Implantacao />
      </Suspense>
    </TecladoProvider>
  );
}
