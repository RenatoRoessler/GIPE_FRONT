import { TIPO_CATEGORIA, TIPO_REGRA, type PrecoRegraView, type PrecoView } from "@/types/preco";
import { situacaoDoPreco } from "./filtros";

const MINUTOS_NO_DIA = 24 * 60;

// "06:30:00" -> 390; horário vazio ou inválido -> null (vale o dia inteiro).
function minutos(value: string | null): number | null {
  const match = value === null ? null : /^(\d{1,2}):(\d{2})/.exec(value);
  return match ? Math.min(Number(match[1]) * 60 + Number(match[2]), MINUTOS_NO_DIA) : null;
}

function intervalo(regra: PrecoRegraView): [number, number] {
  const inicio = minutos(regra.horaInicio);
  const fim = minutos(regra.horaFim);
  return inicio === null || fim === null ? [0, MINUTOS_NO_DIA] : [inicio, Math.max(fim, inicio)];
}

function seSobrepoem(a: PrecoRegraView, b: PrecoRegraView): boolean {
  const [inicioA, fimA] = intervalo(a);
  const [inicioB, fimB] = intervalo(b);
  return inicioA < fimB && inicioB < fimA;
}

function categoriaEmComum(a: PrecoView, b: PrecoView): boolean {
  if (a.categorias.includes(TIPO_CATEGORIA.Todas) || b.categorias.includes(TIPO_CATEGORIA.Todas)) {
    return a.categorias.length > 0 && b.categorias.length > 0;
  }
  return a.categorias.some((categoria) => b.categorias.includes(categoria));
}

// Código do dia da semana -> tabelas em conflito naquele dia.
export interface Conflito {
  dia: number;
  ids: number[];
}

export interface ResultadoConflitos {
  // Dias (códigos da semana) em conflito de cada tabela envolvida.
  diasPorTabela: Map<number, Set<number>>;
  conflitos: Conflito[];
}

// Conflito: duas tabelas Padrão vigentes com regra ativa no mesmo dia, em horários que se sobrepõem e com categoria em comum.
// É só um aviso: a API já recusa empates exatos, então aqui aparece o que sobrou (ex.: sobreposição parcial de horário).
export function detectarConflitos(precos: PrecoView[], agora: Date): ResultadoConflitos {
  const vigentes = precos.filter((preco) => preco.tipoRegra === TIPO_REGRA.Padrao && situacaoDoPreco(preco, agora) === "vigente");
  const diasPorTabela = new Map<number, Set<number>>();
  const idsPorDia = new Map<number, Set<number>>();

  function marcar(dia: number, ...ids: number[]) {
    for (const id of ids) {
      diasPorTabela.set(id, (diasPorTabela.get(id) ?? new Set()).add(dia));
      idsPorDia.set(dia, (idsPorDia.get(dia) ?? new Set()).add(id));
    }
  }

  for (let i = 0; i < vigentes.length; i++) {
    for (let j = i + 1; j < vigentes.length; j++) {
      const a = vigentes[i];
      const b = vigentes[j];
      if (!categoriaEmComum(a, b)) {
        continue;
      }
      for (const regraA of a.regras.filter((regra) => regra.ativo)) {
        for (const regraB of b.regras.filter((regra) => regra.ativo)) {
          if (regraA.diaSemana === regraB.diaSemana && seSobrepoem(regraA, regraB)) {
            marcar(regraA.diaSemana, a.rotatividadeId, b.rotatividadeId);
          }
        }
      }
    }
  }

  const conflitos = [...idsPorDia.entries()]
    .sort(([diaA], [diaB]) => diaA - diaB)
    .map(([dia, ids]) => ({ dia, ids: [...ids] }));

  return { diasPorTabela, conflitos };
}
