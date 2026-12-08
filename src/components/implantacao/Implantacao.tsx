"use client";

import { useSearchParams } from "next/navigation";
import { Inicio } from "./Inicio";
import { PassoNotaFiscal } from "./PassoNotaFiscal";
import { PassoPagamento } from "./PassoPagamento";
import { PassoPrecos } from "./PassoPrecos";
import { PassoRegras } from "./PassoRegras";

export function Implantacao() {
  switch (useSearchParams().get("passo")) {
    case "regras":
      return <PassoRegras />;
    case "precos":
      return <PassoPrecos />;
    case "nota":
      return <PassoNotaFiscal />;
    case "pagamento":
      return <PassoPagamento />;
    default:
      return <Inicio />;
  }
}
