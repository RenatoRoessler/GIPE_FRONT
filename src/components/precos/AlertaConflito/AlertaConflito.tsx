import { DIAS_SEMANA_PRECO, type PrecoView } from "@/types/preco";
import type { Conflito } from "../conflitos";
import { Alerta, Texto, Titulo } from "./AlertaConflito.styles";

export interface AlertaConflitoProps {
  conflitos: Conflito[];
  precos: PrecoView[];
}

function nomeDoDia(codigo: number): string {
  return (DIAS_SEMANA_PRECO.find((dia) => dia.codigo === codigo)?.label ?? "").replace("-feira", "").toLowerCase();
}

function juntar(itens: string[]): string {
  return itens.length <= 1 ? (itens[0] ?? "") : `${itens.slice(0, -1).join(", ")} e ${itens.at(-1)}`;
}

// Aviso (não bloqueia nada): duas tabelas Padrão vigentes valem ao mesmo tempo no mesmo dia e horário.
export function AlertaConflito({ conflitos, precos }: Readonly<AlertaConflitoProps>) {
  if (conflitos.length === 0) {
    return null;
  }
  const ids = new Set(conflitos.flatMap((conflito) => conflito.ids));
  const nomes = precos.filter((preco) => ids.has(preco.rotatividadeId)).map((preco) => preco.descricao);
  const dias = conflitos.map((conflito) => nomeDoDia(conflito.dia));

  return (
    <Alerta role="status">
      <Titulo>Conflito de preços</Titulo>
      <Texto>
        {juntar(nomes)} valem ao mesmo tempo em {juntar(dias)}. Ajuste os dias ou horários de uma delas.
      </Texto>
    </Alerta>
  );
}
