import { parseMaskedMoney } from "@/lib/money";
import { FORMA_PAGAMENTO, GRUPO_CONFERENCIA, type Conferencia, type Turno, type TurnoFormaPagamento } from "@/types/caixa";

// Conferência da tela: Dinheiro separado; "maquininha" junta todas as outras formas do turno (Pix, cartões e o que mais a API devolver).
export type ValoresConferencia = { fundo: number; dinheiro: number; maquininha: number };

const ehDinheiro = (forma: TurnoFormaPagamento) => forma.formaPagamento === FORMA_PAGAMENTO.Dinheiro;

// Campo vazio ou inválido conta como zero.
export function valorOuZero(texto: string): number {
  const valor = parseMaskedMoney(texto);
  return Number.isFinite(valor) ? valor : 0;
}

const paraCentavos = (valor: number) => Math.round(valor * 100);

export function formasMaquininha(formas: TurnoFormaPagamento[]): TurnoFormaPagamento[] {
  return formas.filter((forma) => !ehDinheiro(forma));
}

// O que o sistema espera de cada campo. O esperado do dinheiro já vem sem o fundo.
export function esperadosConferencia(turno: Pick<Turno, "valorFundoCaixa" | "formasPagamento">): ValoresConferencia {
  const dinheiro = turno.formasPagamento.filter(ehDinheiro).reduce((soma, forma) => soma + paraCentavos(forma.valorEsperado), 0);
  const maquininha = formasMaquininha(turno.formasPagamento).reduce((soma, forma) => soma + paraCentavos(forma.valorEsperado), 0);
  return { fundo: turno.valorFundoCaixa, dinheiro: dinheiro / 100, maquininha: maquininha / 100 };
}

// Conferência como a API recebe: um valor por grupo (dinheiro sem o fundo e maquininha).
export function conferenciaPorGrupo(valores: Pick<ValoresConferencia, "dinheiro" | "maquininha">): Conferencia[] {
  return [
    { grupo: GRUPO_CONFERENCIA.Dinheiro, valorInformado: valores.dinheiro },
    { grupo: GRUPO_CONFERENCIA.Maquininha, valorInformado: valores.maquininha },
  ];
}

// Fundo de caixa enviado à API: o campo "Fundo de caixa", ou null quando vazio (a API assume o padrão).
export function valorFundoEnvio(fundoTexto: string): number | null {
  return fundoTexto.trim() === "" ? null : valorOuZero(fundoTexto);
}

export function totaisConferencia(valores: ValoresConferencia): { totalTurno: number; totalEmCaixa: number } {
  const totalTurno = paraCentavos(valores.dinheiro) + paraCentavos(valores.maquininha);
  return { totalTurno: totalTurno / 100, totalEmCaixa: (totalTurno + paraCentavos(valores.fundo)) / 100 };
}

// Diferença do campo (digitado − esperado); null enquanto o campo está vazio, para não acusar falta antes de digitar.
export function diferencaDoCampo(texto: string, esperado: number): number | null {
  if (texto.trim() === "") {
    return null;
  }
  return (paraCentavos(valorOuZero(texto)) - paraCentavos(esperado)) / 100;
}
