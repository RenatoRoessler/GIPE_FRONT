import { DIAS_SEMANA_PRECO, type PrecoRegraView } from "@/types/preco";
import { Dia, Dias } from "./DiasDaSemana.styles";

const INICIAIS = ["D", "S", "T", "Q", "Q", "S", "S"];

export interface DiasDaSemanaProps {
  regras: PrecoRegraView[];
  // Dias (códigos da semana) em conflito com outra tabela: ficam em destaque.
  emConflito?: ReadonlySet<number>;
}

// Os 7 dias (D S T Q Q S S), com os de aplicação marcados. O texto equivalente vai no nome acessível.
export function DiasDaSemana({ regras, emConflito }: Readonly<DiasDaSemanaProps>) {
  const ativos = new Set(regras.filter((regra) => regra.ativo).map((regra) => regra.diaSemana));
  const nomes = DIAS_SEMANA_PRECO.filter((dia) => ativos.has(dia.codigo)).map((dia) => dia.label.replace("-feira", ""));
  const conflitos = DIAS_SEMANA_PRECO.filter((dia) => emConflito?.has(dia.codigo)).map((dia) => dia.label.replace("-feira", ""));
  const rotulo = `Dias: ${nomes.length > 0 ? nomes.join(", ") : "nenhum"}${conflitos.length > 0 ? `. Em conflito: ${conflitos.join(", ")}` : ""}`;

  return (
    <Dias role="img" aria-label={rotulo}>
      {DIAS_SEMANA_PRECO.map((dia, indice) => (
        <Dia key={dia.codigo} $ativo={ativos.has(dia.codigo)} $conflito={emConflito?.has(dia.codigo) ?? false} aria-hidden="true">
          {INICIAIS[indice]}
        </Dia>
      ))}
    </Dias>
  );
}
