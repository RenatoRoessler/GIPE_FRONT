import { ApiError } from "@/lib/api/errors";
import { CATEGORIA_VEICULO, CATEGORIA_VEICULO_OPTIONS } from "@/types/veiculo";
import { CategoriaIcon } from "../categoriaIcons";
import type { PlacaLookupStatus } from "../usePlacaLookup";

// Opções, textos e tratamento de erro da entrada de veículo, separados do modal para ele ficar só com o fluxo.

export const CATEGORIAS = CATEGORIA_VEICULO_OPTIONS.map((option) => String(option.value));

// Carros do menor para o maior, depois moto e utilitários (o carro médio é o mais comum no pátio).
const ORDEM_CATEGORIAS: number[] = [
  CATEGORIA_VEICULO.CarroPequeno,
  CATEGORIA_VEICULO.CarroMedio,
  CATEGORIA_VEICULO.CarroGrande,
  CATEGORIA_VEICULO.Moto,
  CATEGORIA_VEICULO.Caminhonete,
  CATEGORIA_VEICULO.Caminhao,
];

export const CATEGORIA_OPTIONS = [...CATEGORIA_VEICULO_OPTIONS]
  .sort((a, b) => ORDEM_CATEGORIAS.indexOf(a.value) - ORDEM_CATEGORIAS.indexOf(b.value))
  .map((option) => ({
  value: String(option.value),
  label: option.label,
  icon: <CategoriaIcon categoria={option.value} />,
}));

export function placaHint(status: PlacaLookupStatus): { hint?: string; tone?: "muted" | "success" | "danger" } {
  switch (status.state) {
    case "loading":
      return { hint: "Consultando placa…", tone: "muted" };
    case "found":
      return { hint: "Dados do cadastro preenchidos.", tone: "success" };
    case "not_found":
      return { hint: "Placa sem cadastro: preencha o modelo e escolha a categoria.", tone: "muted" };
    case "error":
      return { hint: "Não foi possível consultar a placa. Preencha os dados manualmente.", tone: "danger" };
    default:
      return {};
  }
}

// "categoria", "categoria e cor", "categoria, modelo e cor".
export function listaEmPortugues(itens: string[]): string {
  return itens.length > 1 ? `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1]}` : (itens[0] ?? "");
}

// O back devolve um texto genérico ("Um ou mais erros ocorreram") e as mensagens de verdade em `errors`.
export function mensagensDoErro(error: Error): string[] {
  const detalhes: string[] = [];
  const erros = error instanceof ApiError ? error.details : undefined;
  if (Array.isArray(erros)) {
    // Regras de negócio: [{ code, message }].
    for (const erro of erros) {
      if (erro.message) {
        detalhes.push(erro.message);
      }
    }
  } else if (erros) {
    // Validação do modelo: { campo: [mensagens] }.
    detalhes.push(...Object.values(erros).flat());
  }
  return detalhes.length > 0 ? detalhes : [error.message];
}
