"use client";

import { useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ConfiguracaoEntradaForm } from "@/components/configuracoes/ConfiguracaoEntradaForm";
import { RecebimentoOnline } from "@/components/configuracoes/RecebimentoOnline";
import { useConfiguracao } from "@/components/configuracoes/useConfiguracao";
import { useConexao } from "@/components/configuracoes/useRecebimento";
import { retornoParaImplantacao } from "@/lib/implantacao";
import { ErroSemPermissao } from "@/components/layout/ErroSemPermissao";
import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { Skeleton } from "@/components/ui/Skeleton";
import { Text } from "@/components/ui/Text";
import { useCan } from "@/hooks/useCan";
import { isForbiddenError } from "@/lib/api/errors";
import { AREA } from "@/lib/permissoes";
import { Page, SkeletonCard, StatusRow, TitleGroup } from "./ConfiguracoesPage.styles";

const LINHAS_DO_ESQUELETO = 3;

export function ConfiguracoesPage() {
  const podeEditar = useCan(AREA.Configuracoes);
  const podeConectar = useCan(AREA.Recebimento);
  const router = useRouter();
  // Conexão iniciada no primeiro acesso: o resultado é mostrado lá, não aqui.
  const [destino] = useState(() => (typeof window === "undefined" ? null : retornoParaImplantacao(window.location.search)));
  useEffect(() => {
    if (destino) router.replace(destino);
  }, [destino, router]);
  // Só quem gerencia o recebimento consulta a conexão (para os demais a API responderia 403).
  const conexao = useConexao(podeConectar);
  const semContaConectada = conexao.data?.conectado === false;
  const { configuracao, carregada, carregando, erro, refetch, isFetching } = useConfiguracao();

  return (
    <Page>
      <TitleGroup>
        <Text variant="heading" as="h1">
          Configurações
        </Text>
        <Text variant="muted">Regras da empresa para o dia a dia.</Text>
      </TitleGroup>

      {carregada ? (
        <ConfiguracaoEntradaForm initial={configuracao} podeEditar={podeEditar} semContaConectada={semContaConectada} />
      ) : carregando ? (
        <SkeletonCard role="status" aria-busy="true" aria-label="Carregando as configurações">
          {Array.from({ length: LINHAS_DO_ESQUELETO }, (_, indice) => (
            <Skeleton key={indice} height="56px" />
          ))}
          <Skeleton width="120px" height="44px" />
        </SkeletonCard>
      ) : isForbiddenError(erro) ? (
        <ErroSemPermissao />
      ) : (
        <StatusRow>
          <ErrorBanner role="alert">{erro?.message}</ErrorBanner>
          <Button type="button" variant="secondary" onClick={() => void refetch()} disabled={isFetching}>
            Tentar novamente
          </Button>
        </StatusRow>
      )}

      {podeConectar && !destino && (
        // useSearchParams (retorno da autorização) exige Suspense.
        <Suspense fallback={null}>
          <RecebimentoOnline />
        </Suspense>
      )}
    </Page>
  );
}
