"use client";

import { ReactNode, useState } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { FILTROS_TIPO, opcoesDeTurno, type FiltroMovimentos, type FiltroTipo, type TurnoRef } from "../movimentos";
import { AcoesNaFolha, Barra, Contagem, Exportar, Filtros, GrupoTipo, Opcao } from "./BarraExtrato.styles";

export interface BarraExtratoProps {
  filtro: FiltroMovimentos;
  contagem: Record<FiltroTipo, number>;
  // Sem turnos (ou lista vazia) o filtro por turno não aparece.
  turnos?: TurnoRef[];
  onTipo: (tipo: FiltroTipo) => void;
  onTurno: (turnoId: number | null) => void;
  // Botões de exportação; sem eles a área de exportar some.
  acoes?: ReactNode;
}

// Uma barra só: filtrar (tipo e turno) e exportar (CSV e PDF) na mesma área. No celular, exportar vira um botão que abre as opções.
export function BarraExtrato({ filtro, contagem, turnos, onTipo, onTurno, acoes }: BarraExtratoProps) {
  const isMobile = useIsMobile();
  const [folhaAberta, setFolhaAberta] = useState(false);

  return (
    <Barra>
      <Filtros>
        <GrupoTipo role="group" aria-label="Tipo de movimento">
          {FILTROS_TIPO.map((opcao) => (
            <Opcao key={opcao.id} type="button" $ativa={filtro.tipo === opcao.id} aria-pressed={filtro.tipo === opcao.id} onClick={() => onTipo(opcao.id)}>
              {opcao.label}
              <Contagem>{contagem[opcao.id]}</Contagem>
            </Opcao>
          ))}
        </GrupoTipo>
        {turnos && turnos.length > 0 && (
          <Select label="Turno" value={filtro.turnoId === null ? "" : String(filtro.turnoId)} onChange={(event) => onTurno(event.target.value === "" ? null : Number(event.target.value))}>
            <option value="">Todos os turnos</option>
            {opcoesDeTurno(turnos).map((opcao) => (
              <option key={opcao.value} value={opcao.value}>
                {opcao.label}
              </option>
            ))}
          </Select>
        )}
      </Filtros>
      {acoes &&
        (isMobile ? (
          <>
            <Button type="button" variant="secondary" onClick={() => setFolhaAberta(true)}>
              Exportar
            </Button>
            <BottomSheet open={folhaAberta} title="Exportar extrato" onClose={() => setFolhaAberta(false)}>
              <AcoesNaFolha>{acoes}</AcoesNaFolha>
            </BottomSheet>
          </>
        ) : (
          <Exportar role="group" aria-label="Exportar">
            {acoes}
          </Exportar>
        ))}
    </Barra>
  );
}
