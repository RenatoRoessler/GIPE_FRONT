"use client";

import { toPrecoFormValues } from "@/lib/api/services/preco.mapper";
import { TIPO_CATEGORIA, TIPO_CATEGORIA_OPTIONS, type PrecoView } from "@/types/preco";
import { formatBRL, formatMinutos, formatVigencia, getTipoRegraLabel } from "../format";
import { resumoHorarios } from "../resumoHorarios";
import { SITUACAO_BADGE } from "../situacao";
import { situacaoDoPreco } from "../filtros";
import { usePrecoConvenios } from "../usePrecoConvenios";
import { Fatos } from "./InfoPreco.styles";

export interface InfoPrecoProps {
  preco: PrecoView;
  agora: Date;
}

function categoriasTexto(preco: PrecoView): string {
  if (preco.categorias.length === 0) {
    return "—";
  }
  if (preco.categorias.includes(TIPO_CATEGORIA.Todas)) {
    return "Todas as categorias";
  }
  return TIPO_CATEGORIA_OPTIONS.filter((option) => preco.categorias.includes(option.value))
    .map((option) => option.label)
    .join(", ");
}

// Aba Info: dados cadastrais da regra. O histórico de alterações depende do back-end (Fase 2).
export function InfoPreco({ preco, agora }: Readonly<InfoPrecoProps>) {
  const convenios = usePrecoConvenios();
  const conveniada =
    preco.empresaConveniadaId === null
      ? null
      : (convenios.data?.find((item) => item.empresaConveniadaId === preco.empresaConveniadaId)?.nome ?? `Empresa nº ${preco.empresaConveniadaId}`);

  return (
    <Fatos>
      <div>
        <dt>Tipo de regra</dt>
        <dd>{getTipoRegraLabel(preco.tipoRegra)}</dd>
      </div>
      {conveniada !== null && (
        <div>
          <dt>Empresa conveniada</dt>
          <dd>{conveniada}</dd>
        </div>
      )}
      <div>
        <dt>Situação</dt>
        <dd>{SITUACAO_BADGE[situacaoDoPreco(preco, agora)].label}</dd>
      </div>
      <div>
        <dt>Vigência</dt>
        <dd>{formatVigencia(preco.inicioVigencia, preco.fimVigencia)}</dd>
      </div>
      <div>
        <dt>Dias e horários</dt>
        <dd>{resumoHorarios(toPrecoFormValues(preco).horarios)}</dd>
      </div>
      <div>
        <dt>Categorias permitidas</dt>
        <dd>{categoriasTexto(preco)}</dd>
      </div>
      <div>
        <dt>Diária</dt>
        <dd>
          {preco.valorDiaria > 0 ? `${formatBRL(preco.valorDiaria)} por ${formatMinutos(preco.periodoDiaria)}` : "Sem diária"}
          {preco.valorAdicionalDiaria > 0 && `, mais ${formatBRL(preco.valorAdicionalDiaria)} por hora extra`}
        </dd>
      </div>
    </Fatos>
  );
}
