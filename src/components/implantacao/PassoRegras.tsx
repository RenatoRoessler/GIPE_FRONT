"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CONFIGURACAO_QUERY_KEY, useConfiguracao } from "@/components/configuracoes/useConfiguracao";
import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { Skeleton } from "@/components/ui/Skeleton";
import { Switch } from "@/components/ui/Switch";
import { Text } from "@/components/ui/Text";
import { getConfiguracao, updateConfiguracao } from "@/lib/api/services/configuracao";
import type { Configuracao } from "@/types/configuracao";
import { Cartao, Grupo, Rodape } from "./Implantacao.styles";
import { Moldura } from "./Moldura";

const OPCOES = [
  { campo: "modelo", titulo: "Modelo do carro", apoio: "Ex.: Corolla" },
  { campo: "cor", titulo: "Cor do carro", apoio: "Ex.: Prata" },
  { campo: "prisma", titulo: "Número do prisma", apoio: "De 1 a 999. Mensalista pode entrar sem ele." },
  { campo: "servicos", titulo: "Serviços (lava-rápido)", apoio: "Permite acrescentar lavagem e outros serviços aos veículos no pátio." },
] as const;

type Regras = Pick<Configuracao, (typeof OPCOES)[number]["campo"]>;

function Formulario({ inicial }: { inicial: Regras }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [regras, setRegras] = useState<Regras>(() => ({ modelo: inicial.modelo, cor: inicial.cor, prisma: inicial.prisma, servicos: inicial.servicos }));
  const salvar = useMutation({
    // Relê antes de gravar: o PUT substitui a configuração inteira.
    mutationFn: async () => updateConfiguracao({ ...(await getConfiguracao()), ...regras }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: CONFIGURACAO_QUERY_KEY });
      router.push("/implantacao?passo=precos");
    },
  });

  return (
    <>
      <Grupo>
        {OPCOES.map(({ campo, titulo, apoio }) => (
          <Cartao key={campo}>
            <Switch label={titulo} checked={regras[campo]} onCheckedChange={(ligado) => setRegras({ ...regras, [campo]: ligado })} />
            <Text variant="muted">{apoio}</Text>
          </Cartao>
        ))}
        <Text variant="muted">A placa é sempre obrigatória.</Text>
      </Grupo>
      <Rodape>
        {salvar.isError && <ErrorBanner role="alert">{salvar.error.message}</ErrorBanner>}
        <Button type="button" disabled={salvar.isPending || salvar.isSuccess} onClick={() => salvar.mutate()}>
          {salvar.isPending ? "Salvando…" : "Salvar e continuar"}
        </Button>
      </Rodape>
    </>
  );
}

export function PassoRegras() {
  const { configuracao, carregada, erro, refetch } = useConfiguracao();

  return (
    <Moldura passo={2} voltarPara="/implantacao" titulo="Regras do dia a dia" apoio="Já deixamos o mais comum ligado. Dá para mudar depois em Mais › Configurações.">
      {carregada ? (
        <Formulario inicial={configuracao} />
      ) : erro ? (
        <Grupo>
          <ErrorBanner role="alert">{erro.message}</ErrorBanner>
          <Button type="button" variant="secondary" onClick={() => void refetch()}>
            Tentar novamente
          </Button>
        </Grupo>
      ) : (
        <Skeleton height="320px" />
      )}
    </Moldura>
  );
}
