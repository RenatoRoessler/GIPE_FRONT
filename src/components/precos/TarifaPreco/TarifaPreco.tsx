import { TIPO_CATEGORIA, TIPO_CATEGORIA_OPTIONS, TIPO_REGRA, type PrecoView } from "@/types/preco";
import { formatBRL, formatMinutos, formatVigencia } from "../format";
import { Aviso, Caixa, Categorias, Cabecalho, Indicador, Indicadores, Linha, Riscado, Rodape } from "./TarifaPreco.styles";

export interface TarifaPrecoProps {
  preco: PrecoView;
}

function categoriasDaTabela(preco: PrecoView): string[] {
  if (preco.categorias.includes(TIPO_CATEGORIA.Todas)) {
    return ["Todas as categorias"];
  }
  return TIPO_CATEGORIA_OPTIONS.filter((option) => preco.categorias.includes(option.value)).map((option) => option.label);
}

function valorComDesconto(valor: number, percentual: number | null): number {
  return percentual === null ? valor : Math.round(valor * (100 - percentual)) / 100;
}

// Aba Tarifa: tolerâncias, categorias atendidas, degraus e diária. Os valores valem para todas as categorias da tabela.
export function TarifaPreco({ preco }: Readonly<TarifaPrecoProps>) {
  const convenio = preco.tipoRegra === TIPO_REGRA.Convenio && preco.faixas.some((faixa) => faixa.percentualConveniada !== null);
  const categorias = categoriasDaTabela(preco);

  return (
    <>
      <Indicadores>
        <Indicador>
          Tolerância de entrada
          <b>{preco.toleranciaEntradaMinutos} min</b>
        </Indicador>
        <Indicador>
          Troca de faixa
          <b>{preco.toleranciaAlteracaoFaixaMinutos} min</b>
        </Indicador>
      </Indicadores>

      {categorias.length > 0 && (
        <Categorias aria-label="Categorias atendidas">
          {categorias.map((categoria) => (
            <span key={categoria}>{categoria}</span>
          ))}
        </Categorias>
      )}

      <Caixa>
        {preco.faixas.length === 0 ? (
          <Aviso>Nenhum degrau cadastrado.</Aviso>
        ) : (
          <>
            <Cabecalho $colunas={convenio ? 3 : 2}>
              <span>Permanência</span>
              {convenio ? (
                <>
                  <span>Cheio</span>
                  <span>Conveniado</span>
                </>
              ) : (
                <span>Valor</span>
              )}
            </Cabecalho>
            {preco.faixas.map((faixa) => (
              <Linha key={faixa.minutosLimite} $colunas={convenio ? 3 : 2}>
                <span>Até {formatMinutos(faixa.minutosLimite)}</span>
                {convenio ? (
                  <>
                    <Riscado>{formatBRL(faixa.valor)}</Riscado>
                    <b>{formatBRL(valorComDesconto(faixa.valor, faixa.percentualConveniada))}</b>
                  </>
                ) : (
                  <b>{formatBRL(faixa.valor)}</b>
                )}
              </Linha>
            ))}
          </>
        )}
        {preco.valorDiaria > 0 && (
          <Linha $colunas={2}>
            <span>Diária de {formatMinutos(preco.periodoDiaria)}</span>
            <b>{formatBRL(preco.valorDiaria)}</b>
          </Linha>
        )}
      </Caixa>

      {preco.valorAdicionalDiaria > 0 && (
        <Rodape>
          Depois da diária, <b>{formatBRL(preco.valorAdicionalDiaria)}</b> por hora extra
        </Rodape>
      )}
      {preco.tipoRegra === TIPO_REGRA.Evento && <Rodape>Janela do evento: {formatVigencia(preco.inicioVigencia, preco.fimVigencia)}</Rodape>}
    </>
  );
}
