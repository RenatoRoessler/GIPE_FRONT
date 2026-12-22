import { formatDocumentoAuto, normalizeDocumento } from "@/lib/documento";
import { formatBRL } from "@/lib/money";
import { formatPlacaExibicao } from "@/lib/placa";
import { mesAnterior } from "@/lib/periodo";
import { mesAtual } from "@/lib/periodoNotas";
import type { NotaFiscal, PeriodoNotas } from "@/types/notaFiscal";

export type TipoLista = "pendentes" | "lancadas";

// Datas ISO sem fuso se comparam como texto; sem data, a nota vai para o fim.
function porData(a: string | null, b: string | null, sentido: 1 | -1): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return a < b ? -sentido : sentido;
}

// Pendentes: as que esperam há mais tempo primeiro.
export function ordenarPendentes(notas: NotaFiscal[]): NotaFiscal[] {
  return [...notas].sort((a, b) => porData(a.dataSolicitacao, b.dataSolicitacao, 1));
}

// Lançadas: as mais recentes primeiro (pela data do lançamento, ou da solicitação quando ela falta).
export function ordenarLancadas(notas: NotaFiscal[]): NotaFiscal[] {
  return [...notas].sort((a, b) => porData(a.dataLancamento ?? a.dataSolicitacao, b.dataLancamento ?? b.dataSolicitacao, -1));
}

export function ordenarNotas(notas: NotaFiscal[], tipo: TipoLista): NotaFiscal[] {
  return tipo === "pendentes" ? ordenarPendentes(notas) : ordenarLancadas(notas);
}

// Quantidade e total em reais (notas sem valor entram na contagem, não na soma), em centavos para não somar ponto flutuante.
export function resumirNotas(notas: NotaFiscal[]): { quantidade: number; total: number } {
  const centavos = notas.reduce((soma, nota) => soma + Math.round((nota.valor ?? 0) * 100), 0);
  return { quantidade: notas.length, total: centavos / 100 };
}

export type FiltroPendentes = "todas" | "sem-documento" | "atrasadas";
export type FiltroLancadas = "mes" | "mes-passado" | "periodo";

export const FILTROS_PENDENTES: { id: FiltroPendentes; label: string }[] = [
  { id: "todas", label: "Todas" },
  { id: "sem-documento", label: "Sem CPF/CNPJ" },
  { id: "atrasadas", label: "Há 2 dias ou mais" },
];

export const FILTROS_LANCADAS: { id: FiltroLancadas; label: string }[] = [
  { id: "mes", label: "Este mês" },
  { id: "mes-passado", label: "Mês passado" },
  { id: "periodo", label: "Escolher período" },
];

// Período de cada atalho das lançadas; "periodo" mantém o que a pessoa escolheu.
export function periodoDoFiltro(filtro: Exclude<FiltroLancadas, "periodo">, hoje: Date): PeriodoNotas {
  if (filtro === "mes") return mesAtual(hoje);
  const anterior = mesAnterior(hoje);
  return { de: anterior.de, ate: anterior.ate };
}

const DIA_MS = 86_400_000;

// "2026-12-18T10:12:02" vira o dia civil local (meia-noite), sem fuso.
function diaCivil(iso: string): number {
  const [ano, mes, dia] = iso.slice(0, 10).split("-").map(Number);
  return new Date(ano, mes - 1, dia).getTime();
}

// Dias de calendário entre a solicitação e hoje (0 = hoje); nulo quando a nota não tem data.
export function idadeEmDias(nota: NotaFiscal, hoje: Date): number | null {
  if (!nota.dataSolicitacao) return null;
  const dia = diaCivil(nota.dataSolicitacao);
  if (Number.isNaN(dia)) return null;
  const inicioHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()).getTime();
  return Math.max(0, Math.round((inicioHoje - dia) / DIA_MS));
}

export function ehAtrasada(nota: NotaFiscal, hoje: Date): boolean {
  return (idadeEmDias(nota, hoje) ?? 0) >= 2;
}

export function rotuloIdade(nota: NotaFiscal, hoje: Date): string | null {
  const dias = idadeEmDias(nota, hoje);
  if (dias === null) return null;
  if (dias === 0) return "hoje";
  if (dias === 1) return "ontem";
  return `há ${dias} dias`;
}

function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

// Busca por placa, cliente, e-mail, documento, serviço ou número da nota; documento também casa só pelos dígitos.
export function casaBusca(nota: NotaFiscal, busca: string): boolean {
  const termo = normalizar(busca.trim());
  if (termo === "") return true;
  const campos = [nota.placa, nota.nome, nota.email, nota.documento, nota.servico, nota.numeroNfse];
  if (campos.some((campo) => campo !== null && normalizar(campo).includes(termo))) return true;
  const digitos = normalizeDocumento(termo);
  return digitos.length >= 3 && nota.documento !== null && normalizeDocumento(nota.documento).includes(digitos);
}

export function filtrarPendentes(notas: NotaFiscal[], filtro: FiltroPendentes, busca: string, hoje: Date): NotaFiscal[] {
  return notas.filter((nota) => {
    if (filtro === "sem-documento" && nota.documento !== null) return false;
    if (filtro === "atrasadas" && !ehAtrasada(nota, hoje)) return false;
    return casaBusca(nota, busca);
  });
}

export function filtrarLancadas(notas: NotaFiscal[], busca: string): NotaFiscal[] {
  return notas.filter((nota) => casaBusca(nota, busca));
}

const JANELA_DUPLICADA_MS = 10 * 60_000;

// Outro pedido pendente do mesmo cliente, placa e valor, feito com poucos minutos de diferença.
export function possivelDuplicada(nota: NotaFiscal, todas: NotaFiscal[]): boolean {
  if (nota.dataLancamento !== null || nota.dataSolicitacao === null || nota.email === null || nota.valor === null) return false;
  const quando = new Date(nota.dataSolicitacao).getTime();
  return todas.some(
    (outra) =>
      outra !== nota &&
      outra.notaFiscalId !== nota.notaFiscalId &&
      outra.dataLancamento === null &&
      outra.dataSolicitacao !== null &&
      outra.email?.toLowerCase() === nota.email?.toLowerCase() &&
      outra.placa === nota.placa &&
      outra.valor === nota.valor &&
      Math.abs(new Date(outra.dataSolicitacao).getTime() - quando) < JANELA_DUPLICADA_MS,
  );
}

// Só o lançamento manual volta a Pendente; nota emitida pelo sistema tem `nfseEmissaoGuid`.
export function podeDesfazer(nota: NotaFiscal): boolean {
  return nota.dataLancamento !== null && nota.nfseEmissaoGuid === null;
}

// Texto para quem vai emitir a nota no portal.
export function textoCopiar(nota: NotaFiscal, nome: string, documento: string): string {
  return [
    `Tomador: ${nome.trim() || "não informado"}`,
    `CPF/CNPJ: ${documento.trim() ? formatDocumentoAuto(documento) : "não informado"}`,
    `E-mail: ${nota.email ?? "não informado"}`,
    `Serviço: ${tituloNota(nota)}`,
    `Valor: ${nota.valor !== null ? formatBRL(nota.valor) : "não informado"}`,
  ].join("\n");
}

// "PLACA · Serviço", ou só o que houver.
export function tituloNota(nota: NotaFiscal): string {
  const placa = nota.placa ? formatPlacaExibicao(nota.placa) : null;
  return [placa, nota.servico].filter(Boolean).join(" · ") || "Pedido de nota";
}

export function textoResumo({ quantidade }: { quantidade: number }, tipo: TipoLista): string {
  const nota = quantidade === 1 ? "nota" : "notas";
  if (tipo === "pendentes") {
    return `${quantidade} ${nota} ${quantidade === 1 ? "pendente" : "pendentes"}`;
  }
  return `${quantidade} ${nota} ${quantidade === 1 ? "lançada" : "lançadas"} no período`;
}
