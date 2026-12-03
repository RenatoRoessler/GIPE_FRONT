"use client";

import { usePathname } from "next/navigation";
import { Logo } from "@/components/ui/Logo";
import { Contador, Marca, Nav, NavItem } from "./Nav.styles";
import { usePatioCliente } from "./queries";

const INICIO = "/mensalista";
const ABAS = [
  { href: INICIO, nome: "Início", icone: "M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6" },
  { href: `${INICIO}/contratos`, nome: "Contratos", icone: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6" },
  { href: `${INICIO}/utilizacao`, nome: "Utilização", icone: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2" },
  { href: `${INICIO}/pagamentos`, nome: "Pagamentos", icone: "M3 6h18v13H3zM3 10h18M7 15h4" },
  { href: `${INICIO}/conta`, nome: "Conta", icone: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" },
];

export function NavCliente() {
  const caminho = usePathname();
  // Só as para pagar agora (a mesma lista do aviso do Início), não toda cobrança pendente.
  const paraPagar = usePatioCliente().data?.cobrancasParaPagar.length ?? 0;
  return (
    <Nav aria-label="Menu principal">
      <Marca>
        <Logo align="start" size={28} />
      </Marca>
      {ABAS.map(({ href, nome, icone }) => {
        const atual = href === INICIO ? caminho === href : caminho.startsWith(href);
        return (
          <NavItem key={href} href={href} $atual={atual} aria-current={atual ? "page" : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={icone} />
            </svg>
            {nome}
            {nome === "Pagamentos" && paraPagar > 0 && <Contador aria-label={`${paraPagar} para pagar`}>{paraPagar}</Contador>}
          </NavItem>
        );
      })}
    </Nav>
  );
}
