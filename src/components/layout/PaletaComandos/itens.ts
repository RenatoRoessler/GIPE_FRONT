import { isNavAction, navItemsPermitidos, GRUPOS_NAV } from "@/lib/nav";
import { AREA, podeAcessar } from "@/lib/permissoes";
import type { PatioVeiculo } from "@/types/patio";
import type { PerfilUsuario } from "@/types/usuario";

export type GrupoPaleta = "Veículos" | "Ações" | "Telas";

export type ItemPaleta = {
  id: string;
  grupo: GrupoPaleta;
  rotulo: string;
  // Texto de apoio à direita: o grupo do menu, o modelo do veículo.
  apoio?: string;
  // O que acontece ao escolher; a paleta fecha antes.
  acao: { tipo: "ir"; href: string } | { tipo: "entrada" } | { tipo: "saida" };
};

const LIMITE = 8;

// Sem acento, minúsculas, sem hífen: "Conferência de pátio" casa com "conferencia".
export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[-\s]+/g, " ")
    .trim();
}

function casa(rotulo: string, termo: string): boolean {
  return termo === "" || termo.split(" ").every((palavra) => normalizar(rotulo).includes(palavra));
}

const TITULO_DO_GRUPO = new Map<string, string>(GRUPOS_NAV.map((grupo) => [grupo.id, grupo.titulo]));

// Telas do menu que o perfil pode abrir, mais as ações de Entrada e Saída, mais os veículos do pátio pela placa.
// Com busca, os veículos vêm primeiro (a placa é o que o operador mais digita); sem busca, ações e telas.
export function montarItens(perfil: PerfilUsuario | null | undefined, busca: string, veiculos: PatioVeiculo[] = []): ItemPaleta[] {
  const termo = normalizar(busca);
  const placa = busca.toUpperCase().replace(/[^A-Z0-9]/g, "");

  const itensVeiculo: ItemPaleta[] =
    placa.length >= 2
      ? veiculos
          .filter((veiculo) => veiculo.placa.includes(placa))
          .slice(0, 4)
          .map((veiculo) => ({
            id: `veiculo-${veiculo.patioId}`,
            grupo: "Veículos",
            rotulo: veiculo.placa,
            apoio: veiculo.modelo ?? undefined,
            acao: { tipo: "ir", href: `/patio/${veiculo.patioId}` },
          }))
      : [];

  const acoes: ItemPaleta[] = podeAcessar(perfil, AREA.Patio)
    ? [
        { id: "acao-entrada", grupo: "Ações", rotulo: "Entrada de veículo", acao: { tipo: "entrada" } },
        { id: "acao-saida", grupo: "Ações", rotulo: "Saída de veículo", acao: { tipo: "saida" } },
      ]
    : [];

  const telas: ItemPaleta[] = navItemsPermitidos(perfil)
    .filter((item) => !isNavAction(item))
    .map((item) => ({
      id: `tela-${(item as { href: string }).href}`,
      grupo: "Telas" as const,
      rotulo: item.label,
      apoio: item.grupo ? TITULO_DO_GRUPO.get(item.grupo) : undefined,
      acao: { tipo: "ir" as const, href: (item as { href: string }).href },
    }));

  return [...itensVeiculo, ...acoes.filter((item) => casa(item.rotulo, termo)), ...telas.filter((item) => casa(item.rotulo, termo))].slice(0, LIMITE);
}
