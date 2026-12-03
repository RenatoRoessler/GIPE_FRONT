"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { FormularioLoginMensalista } from "@/components/area-mensalista/acesso";
import { MolduraLogin } from "@/components/area-mensalista/MolduraLogin";
import { LoginForm } from "@/components/auth/LoginForm";

// Uma entrada só para o sistema. As contas e sessões continuam separadas: a escolha decide em qual delas a senha é
// conferida, sem testar a senha nas duas.
export function LoginUnico() {
  const searchParams = useSearchParams();
  const [mensalista, setMensalista] = useState(searchParams.get("tipo") === "mensalista");

  if (!mensalista) {
    return <LoginForm troca={{ texto: "Sou mensalista", onTrocar: () => setMensalista(true) }} />;
  }

  return (
    <MolduraLogin titulo="Área do mensalista" troca={{ texto: "Sou da equipe do estacionamento", onTrocar: () => setMensalista(false) }}>
      <FormularioLoginMensalista
        aviso={searchParams.get("senha") === "redefinida" ? "Senha redefinida. Entre com a nova senha." : undefined}
      />
    </MolduraLogin>
  );
}
