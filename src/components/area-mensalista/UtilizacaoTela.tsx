"use client";

import { useState } from "react";
import { InlineNotice } from "@/components/ui/InlineNotice";
import { OptionGroup } from "@/components/ui/OptionGroup";
import { PlateDisplay } from "@/components/ui/PlateDisplay";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatBRL } from "@/lib/money";
import type { Passagem, PeriodoUtilizacao } from "@/types/areaMensalista";
import { Cartao, Colunas, Grade, Legenda, Linha, Mono, Secao, Valor } from "./Area.styles";
import { Consulta, TituloTela } from "./comum";
import { dataCompleta, diaDaSemana, diaMes, hora } from "./format";
import { useUtilizacao } from "./queries";

function LinhaPassagem({ passagem: p }: { passagem: Passagem }) {
  return (
    <div>
      <Linha>
        <PlateDisplay value={p.placa} size="sm" />
        <Mono>
          {hora(p.dataHoraEntrada)} → {p.dataHoraSaida ? hora(p.dataHoraSaida) : "…"}
          {p.saidaEmOutroDia && ` (${diaMes(p.dataHoraSaida)})`}
        </Mono>
        {p.dataHoraSaida ? <span>{p.permanencia}</span> : <StatusBadge tone="mensal">No pátio</StatusBadge>}
      </Linha>
      <Legenda>
        {p.tipoMensal} · {p.estacionamento}
        {p.avulso && ` · avulso${p.valorPago === null ? "" : ` ${formatBRL(p.valorPago)}`}`}
      </Legenda>
    </div>
  );
}

function Grupo({ titulo, passagens }: { titulo: string; passagens: Passagem[] }) {
  return (
    <section aria-label={titulo}>
      <Secao>{titulo}</Secao>
      <Cartao>
        {passagens.map((p) => (
          <LinhaPassagem key={`${p.placa}-${p.dataHoraEntrada}`} passagem={p} />
        ))}
      </Cartao>
    </section>
  );
}

export function UtilizacaoTela() {
  const [periodo, setPeriodo] = useState<PeriodoUtilizacao>("atual");
  const utilizacao = useUtilizacao(periodo);

  return (
    <>
      <TituloTela>Utilização</TituloTela>
      <Legenda>Entradas e saídas dos seus carros</Legenda>
      <OptionGroup
        legend="Período"
        columns={3}
        value={periodo}
        onChange={(valor) => setPeriodo(valor as PeriodoUtilizacao)}
        options={[
          { value: "atual", label: "Mês atual" },
          { value: "anterior", label: "Mês anterior" },
          { value: "3m", label: "3 meses" },
        ]}
      />
      <Consulta query={utilizacao}>
        {(u) => (
          <>
            <Legenda>
              {dataCompleta(u.inicio)} a {dataCompleta(u.fim)}
            </Legenda>
            <Colunas>
              <Cartao>
                <Legenda>Entradas</Legenda>
                <Valor>{u.totalEntradas}</Valor>
              </Cartao>
              <Cartao>
                <Legenda>Tempo no pátio</Legenda>
                <Valor>{u.tempoNoPatio || "—"}</Valor>
              </Cartao>
            </Colunas>
            {u.limitado && <InlineNotice>Há muitas passagens neste período: as mais antigas ficaram de fora.</InlineNotice>}
            <Grade>
              {u.noPatio.length > 0 && <Grupo titulo="No pátio" passagens={u.noPatio} />}
              {u.dias.map((dia) => (
                <Grupo key={dia.data} titulo={diaDaSemana(dia.data)} passagens={dia.passagens} />
              ))}
            </Grade>
            {u.noPatio.length === 0 && u.dias.length === 0 && <Legenda $centro>Nenhuma entrada nesse período.</Legenda>}
            <Legenda $centro>Horários registrados pelo estacionamento na entrada e na baixa da saída.</Legenda>
          </>
        )}
      </Consulta>
    </>
  );
}
