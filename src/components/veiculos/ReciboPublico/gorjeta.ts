import type { QuickAmountOption } from "@/components/ui/QuickAmountChips";
import { formatBRL, parseMaskedMoney } from "@/lib/money";
import type { GorjetaRecibo } from "@/types/veiculo";
import { CONSULTA_FORA_DA_TELA_PIX_MS, CONSULTA_LIMITADA_MS, CONSULTA_TELA_PIX_MS } from "../ComprovantePublico/pagamentoPix";

// Valor do chip "Outro" (as sugestões usam o próprio valor como texto).
export const OPCAO_OUTRO = "outro";

function emReais(valor: number): number {
  return Math.round(valor * 100) / 100;
}

function rotuloDoValor(valor: number): string {
  return Number.isInteger(valor) ? `R$ ${valor}` : formatBRL(valor);
}

// Chips da escolha: as sugestões do back e, no fim, "Outro".
export function opcoesDeValor(sugestoes: number[]): QuickAmountOption[] {
  return [...sugestoes.map((valor) => ({ value: String(valor), label: rotuloDoValor(valor) })), { value: OPCAO_OUTRO, label: "Outro" }];
}

// Valor digitado (máscara de reais) dentro da faixa do back, com duas casas; `null` se vazio, inválido ou fora da faixa.
export function valorValido(texto: string, minimo: number, maximo: number): number | null {
  const valor = parseMaskedMoney(texto);
  if (!Number.isFinite(valor)) {
    return null;
  }
  const arredondado = emReais(valor);
  return arredondado >= minimo && arredondado <= maximo ? arredondado : null;
}

export function mensagemDaFaixa(minimo: number, maximo: number): string {
  return `Informe um valor entre ${formatBRL(minimo)} e ${formatBRL(maximo)}.`;
}

// Valor a enviar a partir da escolha: o chip marcado ou, em "Outro", o que foi digitado. `null` enquanto não houver valor válido.
export function valorEscolhido(opcao: string | null, digitado: string, gorjeta: Pick<GorjetaRecibo, "valorMinimo" | "valorMaximo">): number | null {
  if (opcao === null) {
    return null;
  }
  if (opcao === OPCAO_OUTRO) {
    return valorValido(digitado, gorjeta.valorMinimo, gorjeta.valorMaximo);
  }
  const valor = Number(opcao);
  return Number.isFinite(valor) ? emReais(valor) : null;
}

export interface EntradaIntervaloGorjeta {
  // Existe gorjeta pendente (escolhida e ainda não paga).
  pendente: boolean;
  // O servidor pediu calma (limite de consultas).
  limitado: boolean;
  // O cliente está olhando a tela do Pix.
  naTelaPix: boolean;
}

// Consulta do recibo até a gorjeta ficar paga: rápida na tela do Pix, mais espaçada fora dela e ainda mais sob limite.
export function intervaloDeConsultaGorjetaMs({ pendente, limitado, naTelaPix }: EntradaIntervaloGorjeta): number | false {
  if (!pendente) {
    return false;
  }
  if (limitado) {
    return CONSULTA_LIMITADA_MS;
  }
  return naTelaPix ? CONSULTA_TELA_PIX_MS : CONSULTA_FORA_DA_TELA_PIX_MS;
}

// A gorjeta já escolhida ainda não foi paga.
export function gorjetaPendente(gorjeta: GorjetaRecibo | null | undefined): boolean {
  return gorjeta?.status === 1;
}

export function gorjetaPaga(gorjeta: GorjetaRecibo | null | undefined): boolean {
  return gorjeta?.status === 2;
}
