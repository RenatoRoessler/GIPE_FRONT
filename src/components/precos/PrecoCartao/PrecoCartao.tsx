"use client";

import { StatusBadge } from "@/components/ui/StatusBadge";
import { TIPO_CATEGORIA, TIPO_CATEGORIA_OPTIONS, type PrecoView } from "@/types/preco";
import { DiasDaSemana } from "../DiasDaSemana";
import { situacaoDoPreco, tipoDoPreco } from "../filtros";
import { getTipoRegraLabel } from "../format";
import { resumoCartao } from "../resumoPreco";
import { SITUACAO_BADGE } from "../situacao";
import { Categorias, Cartao, Chevron, Nome, Preco, PrecoDestaque, PrecoDetalhe, Situacao, Tipo } from "./PrecoCartao.styles";

export interface PrecoCartaoProps {
  preco: PrecoView;
  agora: Date;
  // Dias em conflito com outra tabela.
  diasEmConflito?: ReadonlySet<number>;
  onAbrir: (id: number) => void;
}

function categoriasDoCartao(preco: PrecoView): string[] {
  const todas = TIPO_CATEGORIA_OPTIONS.filter((option) => option.value !== TIPO_CATEGORIA.Todas);
  if (preco.categorias.includes(TIPO_CATEGORIA.Todas) || (preco.categorias.length > 0 && preco.categorias.length === todas.length)) {
    return ["Todas as categorias"];
  }
  return todas.filter((option) => preco.categorias.includes(option.value)).map((option) => option.label);
}

// Cartão de uma tabela na lista: abrir mostra o detalhe, nunca a edição. Dá, de relance, tipo, situação, dias e valor.
export function PrecoCartao({ preco, agora, diasEmConflito, onAbrir }: Readonly<PrecoCartaoProps>) {
  const situacao = SITUACAO_BADGE[situacaoDoPreco(preco, agora)];
  const resumo = resumoCartao(preco);
  const categorias = categoriasDoCartao(preco);

  return (
    <Cartao type="button" $tipo={tipoDoPreco(preco)} onClick={() => onAbrir(preco.rotatividadeId)}>
      <Nome>{preco.descricao}</Nome>
      <Preco>
        <PrecoDestaque>{resumo.destaque}</PrecoDestaque>
        {resumo.detalhe && <PrecoDetalhe>{resumo.detalhe}</PrecoDetalhe>}
      </Preco>
      <Chevron aria-hidden="true">›</Chevron>
      <Tipo $tipo={tipoDoPreco(preco)}>{getTipoRegraLabel(preco.tipoRegra)}</Tipo>
      <DiasDaSemana regras={preco.regras} emConflito={diasEmConflito} />
      <Situacao>
        <StatusBadge tone={situacao.tone}>{situacao.label}</StatusBadge>
      </Situacao>
      {categorias.length > 0 && (
        <Categorias>
          {categorias.map((categoria) => (
            <span key={categoria}>{categoria}</span>
          ))}
        </Categorias>
      )}
    </Cartao>
  );
}
