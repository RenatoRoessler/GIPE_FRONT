import type { SituacaoComprovante } from "@/types/veiculo";

// Ritmo da verificação de saída: rápido logo depois de abrir a tela (ou de um evento que sugere saída próxima) e cada vez
// mais espaçado depois.
export const INTERVALO_INICIAL_MS = 5_000;
export const INTERVALO_MEDIO_MS = 15_000;
export const INTERVALO_LONGO_MS = 30_000;
export const FIM_FASE_INICIAL_MS = 2 * 60_000;
export const FIM_FASE_MEDIA_MS = 5 * 60_000;
// Sem toque nem rolagem por este tempo, a verificação para até o cliente voltar a interagir.
export const OCIOSIDADE_MAX_MS = 10 * 60_000;

// Mesma regra de código da página do recibo: qualquer outra coisa nem chega à rota.
const TOKEN_RECIBO = /^[A-Za-z0-9]{4,32}$/;

export type Desfecho = { tipo: "recibo"; tokenRecibo: string } | { tipo: "sem-valor"; dataHoraSaida: string | null };

// `decorridoMs`: tempo desde o último início de ritmo (abrir a tela, voltar à aba, retomar ou Pix confirmado).
export function intervaloDaSituacao(decorridoMs: number): number {
  if (decorridoMs < FIM_FASE_INICIAL_MS) {
    return INTERVALO_INICIAL_MS;
  }
  return decorridoMs < FIM_FASE_MEDIA_MS ? INTERVALO_MEDIO_MS : INTERVALO_LONGO_MS;
}

export function estaOcioso(agoraMs: number, ultimaInteracaoMs: number): boolean {
  return agoraMs - ultimaInteracaoMs >= OCIOSIDADE_MAX_MS;
}

// `null` = o veículo continua no pátio (ou a resposta não é utilizável): a tela fica como está.
export function desfechoDaSituacao(resposta: SituacaoComprovante): Desfecho | null {
  if (resposta.situacao !== 2) {
    return null;
  }
  if (resposta.tokenRecibo === null) {
    return { tipo: "sem-valor", dataHoraSaida: resposta.dataHoraSaida };
  }
  // Código fora do formato esperado: seguir para ele levaria o cliente a um "não encontrado".
  return TOKEN_RECIBO.test(resposta.tokenRecibo) ? { tipo: "recibo", tokenRecibo: resposta.tokenRecibo } : null;
}

export function caminhoDoRecibo(tokenRecibo: string): string {
  return `/recibo/${tokenRecibo}`;
}
