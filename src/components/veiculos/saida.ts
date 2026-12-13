import { formaPagamentoLabel } from "@/components/caixa/format";
import { formatBRL, parseMoney } from "@/lib/money";
import type { PaymentsData } from "@/types/adesao";
import { FORMA_PAGAMENTO, FORMA_PAGAMENTO_OPTIONS } from "@/types/caixa";
import type { SaidaConsulta } from "@/types/saida";
import { CATEGORIA_VEICULO_OPTIONS } from "@/types/veiculo";

// Formas oferecidas na tela de saída; o caixa segue usando todas as de FORMA_PAGAMENTO_OPTIONS.
export const FORMAS_SAIDA = [
  { value: String(FORMA_PAGAMENTO.Dinheiro), label: "Dinheiro" },
  { value: String(FORMA_PAGAMENTO.CartaoCredito), label: "Crédito" },
  { value: String(FORMA_PAGAMENTO.CartaoDebito), label: "Débito" },
  { value: String(FORMA_PAGAMENTO.Pix), label: "Pix" },
] as const;

export type FormaSaida = (typeof FORMAS_SAIDA)[number];

export const FORMA_DINHEIRO = String(FORMA_PAGAMENTO.Dinheiro);
export const FORMA_PADRAO = FORMA_DINHEIRO;

// Chave da configuração da empresa (Minha Empresa) que liga ou desliga cada forma da saída.
export const CHAVE_DA_FORMA: Record<FormaSaida["value"], keyof PaymentsData> = {
  [String(FORMA_PAGAMENTO.Dinheiro)]: "dinheiro",
  [String(FORMA_PAGAMENTO.CartaoCredito)]: "cartaoCredito",
  [String(FORMA_PAGAMENTO.CartaoDebito)]: "cartaoDebito",
  [String(FORMA_PAGAMENTO.Pix)]: "pix",
};

// Mantém só as formas que a empresa aceita, na ordem da saída.
export function filtrarFormasAceitas(payments: PaymentsData): FormaSaida[] {
  return FORMAS_SAIDA.filter((forma) => payments[CHAVE_DA_FORMA[forma.value]]);
}

const toCents = (value: number) => Math.round(value * 100);

// Compara em centavos para não depender de ponto flutuante.
export function valoresIguais(a: number, b: number): boolean {
  return toCents(a) === toCents(b);
}

// Mensalista não paga a saída: este é o valor exibido, comparado e enviado.
export function valorACobrar(consulta: Pick<SaidaConsulta, "mensalista" | "valor">): number {
  return consulta.mensalista ? 0 : consulta.valor;
}

// Saída em que ninguém paga: mensalista ou avulso com valor zero (ex.: dentro do tempo grátis).
export function semCobranca(consulta: Pick<SaidaConsulta, "mensalista" | "valor">): boolean {
  return valoresIguais(valorACobrar(consulta), 0);
}

// Valor em reais lido com tolerância: ausente, nulo ou fora do formato vira `null`.
function emReais(valor: unknown): number | null {
  return typeof valor === "number" && Number.isFinite(valor) ? valor : null;
}

export type PagoAntecipado = {
  valor: number;
  forma: number | null;
  dataHora: string | null;
};

// Parte do valor que o cliente já pagou antes de chegar à saída (ex.: Pix pelo comprovante). Só há quando o valor é maior
// que zero; mensalista não paga a saída, então não mostra o que foi pago antes.
export function pagoAntecipado(
  consulta: Pick<SaidaConsulta, "mensalista" | "valorAntecipado" | "formaPagamentoAntecipado" | "dataHoraAntecipado">,
): PagoAntecipado | null {
  const valor = emReais(consulta.valorAntecipado);
  if (consulta.mensalista || valor === null || !(toCents(valor) > 0)) {
    return null;
  }
  return {
    valor,
    forma: emReais(consulta.formaPagamentoAntecipado),
    dataHora: consulta.dataHoraAntecipado || null,
  };
}

// Nome da forma do pagamento antecipado; código ausente ou desconhecido não vira "Forma 7", que o operador não conhece.
export function getFormaAntecipadaLabel(forma: number | null | undefined): string {
  const conhecida = FORMA_PAGAMENTO_OPTIONS.some((option) => option.value === forma);
  return conhecida ? getFormaPagamentoLabel(forma) : "Outra forma";
}

export type LinhaConta = {
  rotulo: string;
  valor: number;
  // Linha que abate o devido (o pago antecipado): aparece com sinal de menos.
  desconto?: boolean;
};

// Como o valor a cobrar se explica: o devido, menos o pago antecipado. Só devolve as linhas se a conta fecha em centavos com
// o valor que o sistema manda cobrar (o `valor` da consulta é quem manda); do contrário a tela mostra só o que foi pago.
export function contaDoValor(consulta: SaidaConsulta): LinhaConta[] | null {
  const antecipado = pagoAntecipado(consulta);
  if (!antecipado) {
    return null;
  }
  const total = emReais(consulta.valorCalculado) ?? consulta.valor + antecipado.valor;
  if (!valoresIguais(total - antecipado.valor, consulta.valor)) {
    return null;
  }

  const permanencia = emReais(consulta.valorPermanencia);
  const servicos = emReais(consulta.valorServicos) ?? 0;
  let devido: LinhaConta[];
  if (!(servicos > 0)) {
    devido = [{ rotulo: "Valor total", valor: total }];
  } else if (permanencia !== null && valoresIguais(permanencia + servicos, total)) {
    devido = [
      { rotulo: "Permanência", valor: permanencia },
      { rotulo: "Serviços", valor: servicos },
    ];
  } else {
    devido = [{ rotulo: "Valor total", valor: total }];
  }
  return [...devido, { rotulo: "Pago antecipado", valor: antecipado.valor, desconto: true }];
}

export function calcularTroco(recebido: number, valor: number): number {
  return Math.max(0, (toCents(recebido) - toCents(valor)) / 100);
}

export function getCategoriaVeiculoLabel(categoria: number): string {
  return CATEGORIA_VEICULO_OPTIONS.find((option) => option.value === categoria)?.label ?? `Categoria ${categoria}`;
}

export function getFormaPagamentoLabel(forma: number | null | undefined): string {
  return formaPagamentoLabel(forma);
}

// Situação do pagamento em dinheiro; também decide se o botão de confirmar pode ser usado.
export function getPagamentoStatus(forma: string, recebido: string, valor: number) {
  if (forma === "") {
    return { canConfirm: false, motivo: "Selecione a forma de pagamento para continuar." };
  }
  if (forma !== FORMA_DINHEIRO) {
    return { canConfirm: true, motivo: undefined };
  }
  const valorRecebido = parseMoney(recebido);
  if (Number.isNaN(valorRecebido)) {
    return { canConfirm: false, motivo: "Informe o valor recebido." };
  }
  if (toCents(valorRecebido) < toCents(valor)) {
    return { canConfirm: false, motivo: `Faltam ${formatBRL(valor - valorRecebido)}.` };
  }
  return { canConfirm: true, motivo: undefined };
}

const PASSO_NOTA_CENTAVOS = 5000;
const PASSO_NOTA_GRANDE_CENTAVOS = 10000;

// Atalhos de "cliente pagou com": as duas próximas notas redondas acima do valor (múltiplo de R$ 50 e, depois, de R$ 100).
// Sempre maiores que o cobrado: o valor exato tem o próprio atalho. Sem cobrança (mensalista), não há o que sugerir.
export function sugerirValoresRecebidos(valor: number): number[] {
  const centavos = toCents(valor);
  if (!(centavos > 0)) {
    return [];
  }
  const primeira = (Math.floor(centavos / PASSO_NOTA_CENTAVOS) + 1) * PASSO_NOTA_CENTAVOS;
  const segunda = (Math.floor(primeira / PASSO_NOTA_GRANDE_CENTAVOS) + 1) * PASSO_NOTA_GRANDE_CENTAVOS;
  return [primeira / 100, segunda / 100];
}
