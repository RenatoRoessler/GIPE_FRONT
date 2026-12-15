import { getSituacao } from "@/lib/api/services/preco.mapper";
import { TIPO_REGRA, type PrecoView, type SituacaoPreco, type TipoRegra } from "@/types/preco";

export type FiltroSituacao = SituacaoPreco;

export const SITUACAO_PADRAO: FiltroSituacao = "vigente";

// Plural no rótulo: o filtro lê "Vigentes · Agendadas · Encerradas · Inativas".
export const FILTRO_SITUACAO_OPTIONS: { value: FiltroSituacao; label: string }[] = [
  { value: "vigente", label: "Vigentes" },
  { value: "agendada", label: "Agendadas" },
  { value: "encerrada", label: "Encerradas" },
  { value: "inativa", label: "Inativas" },
];

const SITUACOES = new Set<string>(FILTRO_SITUACAO_OPTIONS.map((option) => option.value));

// Valor vindo da URL: qualquer coisa fora da lista vira a situação padrão (vigentes).
export function parseFiltroSituacao(value: string | null | undefined): FiltroSituacao {
  return value && SITUACOES.has(value) ? (value as FiltroSituacao) : SITUACAO_PADRAO;
}

// "outros" reúne o que a API devolve fora do enum conhecido (ex.: a tabela padrão criada na adesão).
export type FiltroTipo = "padrao" | "convenio" | "promocional" | "evento" | "outros";

export const FILTRO_TIPO_OPTIONS: { value: FiltroTipo; label: string }[] = [
  { value: "padrao", label: "Padrão" },
  { value: "convenio", label: "Convênio" },
  { value: "evento", label: "Evento" },
  { value: "promocional", label: "Promocional" },
  { value: "outros", label: "Outros" },
];

const TIPOS = new Set<string>(FILTRO_TIPO_OPTIONS.map((option) => option.value));

const TIPO_POR_REGRA: Record<TipoRegra, FiltroTipo> = {
  [TIPO_REGRA.Padrao]: "padrao",
  [TIPO_REGRA.Convenio]: "convenio",
  [TIPO_REGRA.Promocional]: "promocional",
  [TIPO_REGRA.Evento]: "evento",
};

export function tipoDoPreco(preco: PrecoView): FiltroTipo {
  return preco.tipoRegra === null ? "outros" : TIPO_POR_REGRA[preco.tipoRegra];
}

export function getRotuloFiltroTipo(tipo: FiltroTipo): string {
  return FILTRO_TIPO_OPTIONS.find((option) => option.value === tipo)?.label ?? "";
}

// Valor vindo da URL: nulo quando ausente ou desconhecido (quem usa escolhe o primeiro tipo disponível).
export function parseFiltroTipo(value: string | null | undefined): FiltroTipo | null {
  return value && TIPOS.has(value) ? (value as FiltroTipo) : null;
}

export function situacaoDoPreco(preco: PrecoView, agora: Date): SituacaoPreco {
  return getSituacao(preco.ativo, preco.inicioVigencia, preco.fimVigencia, agora);
}

export interface TipoDisponivel {
  tipo: FiltroTipo;
  rotulo: string;
  total: number;
}

// Só os tipos que têm ao menos uma tabela na situação escolhida, cada um com a sua contagem.
export function tiposDisponiveis(precos: PrecoView[], situacao: FiltroSituacao, agora: Date): TipoDisponivel[] {
  const contagem = new Map<FiltroTipo, number>();
  for (const preco of precos) {
    if (situacaoDoPreco(preco, agora) === situacao) {
      const tipo = tipoDoPreco(preco);
      contagem.set(tipo, (contagem.get(tipo) ?? 0) + 1);
    }
  }
  return FILTRO_TIPO_OPTIONS.filter((option) => contagem.has(option.value)).map((option) => ({
    tipo: option.value,
    rotulo: option.label,
    total: contagem.get(option.value) ?? 0,
  }));
}

// O tipo do endereço vale se ainda tem tabelas; senão, o primeiro disponível (ou nenhum).
export function resolverTipo(desejado: FiltroTipo | null, disponiveis: TipoDisponivel[]): FiltroTipo | null {
  if (desejado !== null && disponiveis.some((item) => item.tipo === desejado)) {
    return desejado;
  }
  return disponiveis[0]?.tipo ?? null;
}

export interface FiltroPrecos {
  tipo: FiltroTipo | null;
  situacao: FiltroSituacao;
}

export function filtrarPrecos(precos: PrecoView[], { tipo, situacao }: FiltroPrecos, agora: Date): PrecoView[] {
  return precos.filter((preco) => situacaoDoPreco(preco, agora) === situacao && (tipo === null || tipoDoPreco(preco) === tipo));
}
