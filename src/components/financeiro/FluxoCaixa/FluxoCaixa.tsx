"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { Accordion, AccordionItem } from "@/components/ui/Accordion";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { FiltroPeriodo, type AtalhoPeriodo } from "@/components/ui/FiltroPeriodo";
import { OptionGroup } from "@/components/ui/OptionGroup";
import { Skeleton } from "@/components/ui/Skeleton";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { anoCorrente, mesAnterior, mesCorrente, validarPeriodo, type Periodo } from "@/lib/periodo";
import { AGRUPAMENTO_FLUXO } from "@/types/financeiro";
import { ComposicaoFluxo } from "../ComposicaoFluxo";
import { periodoPorExtenso } from "../format";
import { ListError } from "../ListError";
import { ReguaSaldo } from "../ReguaSaldo";
import { SaldoPeriodo } from "../SaldoPeriodo";
import { TabelaPeriodos } from "../TabelaPeriodos";
import { fluxoParaQuery, financeiroUrl, lerFluxo, type FluxoUrl } from "../url";
import { useFluxo } from "../useFluxo";
import { Blocos, Controles, Nota } from "./FluxoCaixa.styles";

const MAX_DIAS = 366;

const VER_POR = [
  { value: "dia", label: "Dia" },
  { value: "mes", label: "Mês" },
];

function InfoIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8v.01" />
    </svg>
  );
}

export function FluxoCaixa() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isMobile = useIsMobile();
  const [hoje] = useState(() => new Date());
  const [controlesAbertos, setControlesAbertos] = useState(false);
  const fluxoUrl = useMemo(() => lerFluxo(searchParams, hoje), [searchParams, hoje]);
  const periodo: Periodo = { de: fluxoUrl.de, ate: fluxoUrl.ate };

  // O endereço pode ter sido editado à mão: período inválido não vai para o back.
  const erros = validarPeriodo(periodo, { maxDias: MAX_DIAS });
  const periodoValido = !erros.de && !erros.ate;

  const { data, isPending, isError, error, refetch, isFetching } = useFluxo(
    { dataInicio: fluxoUrl.de, dataFim: fluxoUrl.ate, agrupamento: fluxoUrl.ver },
    { enabled: periodoValido },
  );

  const atalhos = useMemo<AtalhoPeriodo[]>(
    () => [
      { id: "mes", label: "Este mês", periodo: mesCorrente(hoje) },
      { id: "anterior", label: "Mês anterior", periodo: mesAnterior(hoje) },
      { id: "ano", label: "Este ano", periodo: anoCorrente(hoje) },
    ],
    [hoje],
  );

  const ir = useCallback(
    (proximo: FluxoUrl) => {
      router.replace(financeiroUrl("fluxo", fluxoParaQuery(proximo, hoje)), { scroll: false });
    },
    [router, hoje],
  );

  // No celular, aplicar um período recolhe os controles: o saldo é o que a pessoa quer ver depois.
  function aplicar(proximo: FluxoUrl) {
    ir(proximo);
    setControlesAbertos(false);
  }

  const controlesCompletos = (
    <Controles>
      <FiltroPeriodo
        periodo={periodo}
        onAplicar={(novo) => aplicar({ ...fluxoUrl, ...novo })}
        maxDias={MAX_DIAS}
        atalhos={atalhos}
        rotuloAplicar="Aplicar"
        recolherCampos={isMobile}
        disabled={isFetching && !isError}
      />
      <OptionGroup
        legend="Ver por"
        options={VER_POR}
        value={fluxoUrl.ver === AGRUPAMENTO_FLUXO.Mes ? "mes" : "dia"}
        onChange={(valor) => aplicar({ ...fluxoUrl, ver: valor === "mes" ? AGRUPAMENTO_FLUXO.Mes : AGRUPAMENTO_FLUXO.Dia })}
        columns={2}
      />
    </Controles>
  );

  // Recolhidos por padrão, mostrando só o período atual ("Este mês · 01/10 a 31/10"). Período inválido abre sozinho.
  const atalhoAtual = atalhos.find((atalho) => atalho.periodo.de === periodo.de && atalho.periodo.ate === periodo.ate);
  const textoPeriodo = periodoPorExtenso(periodo.de, periodo.ate);
  const tituloPeriodo = [atalhoAtual?.label ?? "Período", textoPeriodo].filter(Boolean).join(" · ");
  const controles = isMobile ? (
    <Accordion>
      <AccordionItem
        title={tituloPeriodo}
        summary="Alterar período e agrupamento"
        open={controlesAbertos || !periodoValido}
        onOpenChange={setControlesAbertos}
        hasError={!periodoValido}
      >
        {controlesCompletos}
      </AccordionItem>
    </Accordion>
  ) : (
    controlesCompletos
  );

  if (!periodoValido) {
    return (
      <Blocos $refreshing={false}>
        {controles}
        <ErrorBanner role="alert">{erros.ate ?? erros.de}</ErrorBanner>
      </Blocos>
    );
  }

  if (isError) {
    return (
      <Blocos $refreshing={false}>
        {controles}
        <ListError error={error} what="o fluxo de caixa" onRetry={() => void refetch()} retrying={isFetching} />
      </Blocos>
    );
  }

  if (isPending) {
    return (
      <Blocos $refreshing={false}>
        {!isMobile && controles}
        <div role="status" aria-label="Carregando fluxo de caixa">
          <Skeleton height="96px" />
        </div>
        {isMobile && controles}
        <Skeleton height="160px" />
      </Blocos>
    );
  }

  return (
    <Blocos $refreshing={isFetching} aria-busy={isFetching}>
      {isMobile ? (
        <>
          <SaldoPeriodo fluxo={data} />
          {controles}
        </>
      ) : (
        <>
          {controles}
          <SaldoPeriodo fluxo={data} />
        </>
      )}
      <ReguaSaldo periodos={data.periodos} agrupamento={fluxoUrl.ver} onVerPorMes={() => ir({ ...fluxoUrl, ver: AGRUPAMENTO_FLUXO.Mes })} />
      <ComposicaoFluxo categorias={data.categorias} periodo={periodo} />
      <TabelaPeriodos periodos={data.periodos} agrupamento={fluxoUrl.ver} />
      <Nota>
        <InfoIcon />
        <span>Sangria e suprimento não entram no fluxo: o dinheiro só muda de lugar. Lançamentos feitos pelo caixa contam uma vez só, como lançamento.</span>
      </Nota>
    </Blocos>
  );
}
