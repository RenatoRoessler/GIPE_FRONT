import { TIPO_REGRA, type PrecoView } from "@/types/preco";
import { formatBRL, formatMinutos } from "./format";

export interface ResumoCartao {
  destaque: string;
  detalhe: string | null;
}

// Resumo do cartão da lista, em duas linhas: o que mais importa e o complemento.
// Convênio com desconto: o percentual; nos demais casos, o primeiro degrau e a diária.
export function resumoCartao(preco: PrecoView): ResumoCartao {
  const primeira = [...preco.faixas].sort((a, b) => a.minutosLimite - b.minutosLimite)[0];
  const diaria = preco.valorDiaria > 0 ? `${formatBRL(preco.valorDiaria)} diária` : null;
  const degrau = primeira ? `até ${formatMinutos(primeira.minutosLimite)}` : null;
  const descontos = preco.faixas.map((faixa) => faixa.percentualConveniada ?? 0).filter((percentual) => percentual > 0);

  if (preco.tipoRegra === TIPO_REGRA.Convenio && descontos.length > 0) {
    return { destaque: `${Math.max(...descontos)}% de desconto`, detalhe: primeira ? `${formatBRL(primeira.valor)} ${degrau}` : diaria };
  }
  if (!primeira) {
    return { destaque: diaria ?? "Sem valores", detalhe: null };
  }
  return { destaque: formatBRL(primeira.valor), detalhe: diaria ? `${degrau} · ${diaria}` : degrau };
}
