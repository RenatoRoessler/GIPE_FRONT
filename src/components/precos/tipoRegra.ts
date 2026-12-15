import type { DefaultTheme } from "styled-components";
import type { FiltroTipo } from "./filtros";

// Cor do tipo de regra (faixa e ponto). O nome do tipo sempre aparece em texto: a cor só reforça.
export function corDoTipo(theme: DefaultTheme, tipo: FiltroTipo): string {
  return tipo === "outros" ? theme.colors.steel : theme.colors.tipoRegra[tipo];
}
