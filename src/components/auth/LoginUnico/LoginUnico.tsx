"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { FormularioLoginMensalista } from "@/components/area-mensalista/acesso";
import { Rodape, Topo, Troca } from "@/components/area-mensalista/Acesso.styles";
import { Conteudo, Legenda } from "@/components/area-mensalista/Area.styles";
import { ProvedorMensalista } from "@/components/area-mensalista/ProvedorMensalista";
import { LoginForm } from "@/components/auth/LoginForm";
import { Logo } from "@/components/ui/Logo";
import { OptionGroup } from "@/components/ui/OptionGroup";

type Quem = "equipe" | "mensalista";

// Uma entrada só para o sistema. As contas e sessões continuam separadas: a escolha decide em qual delas a senha é
// conferida, sem testar a senha nas duas.
export function LoginUnico() {
  const searchParams = useSearchParams();
  const [quem, setQuem] = useState<Quem>(searchParams.get("tipo") === "mensalista" ? "mensalista" : "equipe");

  const seletor = (
    <OptionGroup
      legend="Entrar como"
      columns={2}
      value={quem}
      onChange={(valor) => setQuem(valor as Quem)}
      options={[
        { value: "equipe", label: "Equipe" },
        { value: "mensalista", label: "Mensalista" },
      ]}
    />
  );

  if (quem === "equipe") return <LoginForm seletor={seletor} />;

  // Como no protótipo da área do mensalista (tema claro, sem cartão); a volta para a equipe fica discreta no fim.
  return (
    <ProvedorMensalista>
      <Conteudo>
        <Topo>
          <Logo size={34} />
          <Legenda as="h1">Área do mensalista</Legenda>
        </Topo>
        <FormularioLoginMensalista
          aviso={searchParams.get("senha") === "redefinida" ? "Senha redefinida. Entre com a nova senha." : undefined}
        />
        <Rodape>
          <Troca type="button" onClick={() => setQuem("equipe")}>
            Sou da equipe do estacionamento
          </Troca>
        </Rodape>
      </Conteudo>
    </ProvedorMensalista>
  );
}
