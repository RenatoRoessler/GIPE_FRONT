import { parseMaskedMoney } from "@/lib/money";
import { FORMA_PAGAMENTO, type Conferencia, type Turno, type TurnoFormaPagamento } from "@/types/caixa";

// Conferência da tela: Dinheiro separado; "maquininha" junta todas as outras formas do turno (Pix, cartões e o que mais a API devolver).
export type ValoresConferencia = { fundo: number; dinheiro: number; maquininha: number };

export type TipoConferencia = "fechamento" | "passagem";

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

export function temDinheiro(formas: TurnoFormaPagamento[]): boolean {
  return formas.some(ehDinheiro);
}

// O que o sistema espera de cada campo. O esperado do dinheiro já vem sem o fundo.
export function esperadosConferencia(turno: Pick<Turno, "valorFundoCaixa" | "formasPagamento">): ValoresConferencia {
  const dinheiro = turno.formasPagamento.filter(ehDinheiro).reduce((soma, forma) => soma + paraCentavos(forma.valorEsperado), 0);
  const maquininha = formasMaquininha(turno.formasPagamento).reduce((soma, forma) => soma + paraCentavos(forma.valorEsperado), 0);
  return { fundo: turno.valorFundoCaixa, dinheiro: dinheiro / 100, maquininha: maquininha / 100 };
}

// Reparte o total informado entre as formas, proporcional ao esperado, em centavos: a soma bate exatamente com o informado.
// Sem esperado em nenhuma forma, tudo vai para a primeira. O resto do arredondamento fica na última forma com esperado.
export function distribuirMaquininha(formas: TurnoFormaPagamento[], total: number): number[] {
  if (formas.length === 0) {
    return [];
  }
  const totalCentavos = paraCentavos(total);
  const pesos = formas.map((forma) => Math.max(0, paraCentavos(forma.valorEsperado)));
  const somaPesos = pesos.reduce((soma, peso) => soma + peso, 0);
  if (somaPesos === 0) {
    return formas.map((_, indice) => (indice === 0 ? totalCentavos / 100 : 0));
  }
  const ultimo = pesos.reduce((achado, peso, indice) => (peso > 0 ? indice : achado), 0);
  const partes = pesos.map((peso, indice) => (indice === ultimo ? 0 : Math.floor((totalCentavos * peso) / somaPesos)));
  partes[ultimo] = totalCentavos - partes.reduce((soma, parte) => soma + parte, 0);
  return partes.map((parte) => parte / 100);
}

// Uma conferência por forma do turno, como a API espera.
export function conferenciaPorForma(formas: TurnoFormaPagamento[], valores: Pick<ValoresConferencia, "dinheiro" | "maquininha">): Conferencia[] {
  const eletronicas = formasMaquininha(formas);
  const partes = distribuirMaquininha(eletronicas, valores.maquininha);
  return formas.map((forma) => {
    if (ehDinheiro(forma)) {
      return { formaPagamento: forma.formaPagamento, valorInformado: valores.dinheiro };
    }
    return { formaPagamento: forma.formaPagamento, valorInformado: partes[eletronicas.indexOf(forma)] ?? 0 };
  });
}

// Fundo enviado à API. Fechamento: o fundo contado na gaveta. Passagem: o que fica na gaveta para o novo turno
// (fundo + dinheiro conferidos). Fundo vazio vira null: na passagem a API assume o fundo do turno encerrado mais o dinheiro conferido.
export function valorFundoEnvio(tipo: TipoConferencia, fundoTexto: string, dinheiroTexto: string): number | null {
  if (fundoTexto.trim() === "") {
    return null;
  }
  const fundo = valorOuZero(fundoTexto);
  if (tipo === "fechamento") {
    return fundo;
  }
  return (paraCentavos(fundo) + paraCentavos(valorOuZero(dinheiroTexto))) / 100;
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
