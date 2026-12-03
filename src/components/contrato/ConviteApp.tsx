import type { AceiteContrato } from "@/types/contrato";
import { LinkApp, Small } from "./Contrato.styles";
import Link from "next/link";

// Depois do aceite: criar a senha do app do mensalista, ou entrar se o documento já tem conta.
export function ConviteApp({ aceite }: { aceite: AceiteContrato }) {
  if (!aceite.tokenAcesso && !aceite.possuiContaApp) return null;
  const href = aceite.tokenAcesso ? `/mensalista/criar-senha?t=${encodeURIComponent(aceite.tokenAcesso)}` : "/mensalista/login";
  return (
    <div data-no-print="">
      <Small>
        {aceite.tokenAcesso
          ? "Acompanhe a mensalidade, veja seu carro no pátio e pague por PIX no app."
          : "O contrato já está no seu app do mensalista."}
      </Small>
      <LinkApp as={Link} href={href}>{aceite.tokenAcesso ? "Criar senha" : "Entrar no app"}</LinkApp>
    </div>
  );
}
