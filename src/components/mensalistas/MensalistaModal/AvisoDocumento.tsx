"use client";

import { useQuery } from "@tanstack/react-query";
import { InlineNotice } from "@/components/ui/InlineNotice";
import { consultarDocumento } from "@/lib/api/services/mensalista";
import { isValidDocumento, normalizeDocumento } from "@/lib/documento";
import { TIPO_PESSOA } from "@/types/mensalista";

// Aviso no cadastro: o contrato aceito aparece no app de quem tem o documento, então o operador confere a pessoa.
export function AvisoDocumento({ documento, juridica }: { documento: string; juridica: boolean }) {
  const valido = isValidDocumento(documento, juridica ? TIPO_PESSOA.Juridica : TIPO_PESSOA.Fisica);
  const chave = normalizeDocumento(documento);
  const { data } = useQuery({
    queryKey: ["mensalista-documento", chave],
    queryFn: () => consultarDocumento(chave),
    enabled: valido,
    // É só um aviso: se a consulta falhar, o cadastro segue.
    retry: false,
  });

  if (!valido || !data || data.mensalistas.length === 0) return null;
  const nomes = data.mensalistas.map((m) => m.nome).join(", ");
  return (
    <InlineNotice>
      {`Documento já usado por ${nomes}. Confira se é a mesma pessoa.`}
      {data.possuiAcessoApp && " Já tem acesso ao app do mensalista."}
    </InlineNotice>
  );
}
