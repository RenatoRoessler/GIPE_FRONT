import { parseApiDate } from "@/lib/date";
import type { ComprovanteCliente, PagamentoPixPedido } from "@/types/veiculo";

export type TelaPagamento = "ticket" | "pix" | "pago";
export type EstadoCodigo = "valido" | "expirando" | "expirado";

// Consulta do status: rápida enquanto o cliente olha o código, mais espaçada quando ele saiu da tela, e ainda
// mais quando o servidor pediu calma (limite de consultas).
export const CONSULTA_TELA_PIX_MS = 4_000;
export const CONSULTA_FORA_DA_TELA_PIX_MS = 10_000;
export const CONSULTA_LIMITADA_MS = 15_000;
// Nos últimos segundos de validade o código passa a avisar que está acabando.
export const SEGUNDOS_EXPIRANDO = 60;

function paraMs(iso: string | null | undefined): number | null {
  return parseApiDate(iso)?.getTime() ?? null;
}

// Quanto o relógio do servidor está à frente do aparelho. Usar `dataHoraConsulta` como referência evita expirar o
// código antes da hora (ou depois) quando o relógio do aparelho está errado ou em outro fuso.
export function diferencaRelogio(dataHoraConsulta: string | null | undefined, agoraLocalMs: number): number {
  const servidor = paraMs(dataHoraConsulta);
  return servidor === null ? 0 : servidor - agoraLocalMs;
}

export function segundosRestantes(expiraEm: string | null | undefined, agoraServidorMs: number): number | null {
  const fim = paraMs(expiraEm);
  return fim === null ? null : Math.max(0, Math.ceil((fim - agoraServidorMs) / 1000));
}

export function estadoDoCodigo(segundos: number | null): EstadoCodigo {
  if (segundos === null || segundos <= 0) {
    return "expirado";
  }
  return segundos <= SEGUNDOS_EXPIRANDO ? "expirando" : "valido";
}

// "09:42", com os minutos podendo passar de 59 só se a validade for maior que uma hora.
export function formatarContagem(segundos: number): string {
  const total = Math.max(0, Math.floor(segundos));
  const minutos = Math.floor(total / 60);
  return `${String(minutos).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

// Minutos até o fim da cobertura do valor, arredondados para cima; `null` quando o valor não sobe mais.
export function minutosAteLimite(cobreAte: string | null | undefined, agoraServidorMs: number): number | null {
  const fim = paraMs(cobreAte);
  return fim === null ? null : Math.max(0, Math.ceil((fim - agoraServidorMs) / 60_000));
}

export function minutosEntre(inicio: string | null | undefined, fim: string | null | undefined): number | null {
  const de = paraMs(inicio);
  const ate = paraMs(fim);
  return de === null || ate === null ? null : Math.max(0, Math.ceil((ate - de) / 60_000));
}

export function estaPago(comprovante: ComprovanteCliente): boolean {
  return comprovante.pagamentoDigital?.status === 2;
}

// `escolhida` é a tela que o cliente abriu. Sem escolha, quem já pagou abre direto em "pago". Na tela do Pix, o
// pagamento confirmado leva sozinho a "pago"; no ticket, o cliente que voltou só vê o selo.
export function telaEfetiva(pago: boolean, escolhida: TelaPagamento | null): TelaPagamento {
  if (escolhida === null) {
    return pago ? "pago" : "ticket";
  }
  return escolhida === "pix" && pago ? "pago" : escolhida;
}

export interface EntradaPendente {
  comprovante: ComprovanteCliente | undefined;
  pedido: PagamentoPixPedido | null;
  // Quando o comprovante foi recebido (relógio do aparelho): referência para corrigir o relógio.
  recebidoEmMs: number;
  agoraLocalMs: number;
}

// Há um Pix aguardando pagamento: o back o informa como pendente ou o cliente acabou de gerar um código que ainda vale.
// Pago ou com o código vencido, não há mais o que consultar sozinho.
export function pixPendente({ comprovante, pedido, recebidoEmMs, agoraLocalMs }: EntradaPendente): boolean {
  if (!comprovante || estaPago(comprovante)) {
    return false;
  }
  if (pedido) {
    const agoraServidor = agoraLocalMs + diferencaRelogio(comprovante.dataHoraConsulta, recebidoEmMs);
    return (segundosRestantes(pedido.expiraEm, agoraServidor) ?? 0) > 0;
  }
  return comprovante.pagamentoDigital?.status === 1;
}

export interface EntradaIntervalo {
  tela: TelaPagamento;
  // Existe um Pix aguardando pagamento e o código ainda vale.
  pendente: boolean;
  limitado: boolean;
}

// `false` = sem consulta automática (comportamento de antes do Pix).
export function intervaloDeConsultaMs({ tela, pendente, limitado }: EntradaIntervalo): number | false {
  if (!pendente) {
    return false;
  }
  if (limitado) {
    return CONSULTA_LIMITADA_MS;
  }
  return tela === "pix" ? CONSULTA_TELA_PIX_MS : CONSULTA_FORA_DA_TELA_PIX_MS;
}
