import { FILTRO_SITUACAO_OPTIONS, type FiltroSituacao, type FiltroTipo, type TipoDisponivel } from "../filtros";
import { Chip, Chips, Ponto, SituacaoBotao, Situacoes } from "./FiltrosPrecos.styles";

export interface FiltrosPrecosProps {
  tipos: TipoDisponivel[];
  tipo: FiltroTipo | null;
  situacao: FiltroSituacao;
  onTipo: (tipo: FiltroTipo) => void;
  onSituacao: (situacao: FiltroSituacao) => void;
}

// Chips de tipo (com a contagem na situação escolhida) e a situação em texto. Todas as opções ficam visíveis.
export function FiltrosPrecos({ tipos, tipo, situacao, onTipo, onSituacao }: Readonly<FiltrosPrecosProps>) {
  return (
    <>
      {tipos.length > 0 && (
        <Chips role="group" aria-label="Tipo de regra">
          {tipos.map((item) => (
            <Chip key={item.tipo} type="button" $ativo={item.tipo === tipo} aria-pressed={item.tipo === tipo} onClick={() => onTipo(item.tipo)}>
              <Ponto $tipo={item.tipo} aria-hidden="true" />
              {item.rotulo} · {item.total}
            </Chip>
          ))}
        </Chips>
      )}
      <Situacoes role="group" aria-label="Situação">
        {FILTRO_SITUACAO_OPTIONS.map((option) => (
          <SituacaoBotao
            key={option.value}
            type="button"
            $ativo={option.value === situacao}
            aria-pressed={option.value === situacao}
            onClick={() => onSituacao(option.value)}
          >
            {option.label}
          </SituacaoBotao>
        ))}
      </Situacoes>
    </>
  );
}
