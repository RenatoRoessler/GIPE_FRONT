import type { jsPDF } from "jspdf";
import { formatDateTime } from "@/components/caixa/format";
import { formatBRL } from "@/lib/money";
import { formatPhone } from "@/lib/phone";
import type { ComprovanteCliente } from "@/types/veiculo";
import { CONTENT, drawMarca, drawQr, formatPlaca, MARGIN, toLatin1, WIDTH } from "./pdfCupom";

const QR_SIZE = 44;

// O que o recibo do pagamento antecipado diz além dos dados do estacionamento e do veículo.
export type PagamentoParaRecibo = {
  valor: number;
  // Até quando o valor cobre a permanência; `null` se o valor não sobe mais.
  cobreAte: string | null;
  pagoEm: string | null;
  idPix: string | null;
};

type Row = { label: string; value: string };

function buildRows(pagamento: PagamentoParaRecibo): Row[] {
  const rows: Row[] = [
    { label: "Valor", value: formatBRL(pagamento.valor) },
    { label: "Forma", value: "Pix" },
  ];
  if (pagamento.pagoEm) {
    rows.push({ label: "Pago em", value: formatDateTime(pagamento.pagoEm) });
  }
  rows.push({ label: "Saída liberada até", value: pagamento.cobreAte ? formatDateTime(pagamento.cobreAte) : "Sem horário limite" });
  if (pagamento.idPix) {
    rows.push({ label: "ID Pix", value: pagamento.idPix });
  }
  return rows;
}

// Desenha o recibo e devolve a altura usada.
async function render(doc: jsPDF, comprovante: ComprovanteCliente, pagamento: PagamentoParaRecibo): Promise<number> {
  const rows = buildRows(pagamento);
  doc.setTextColor(0, 0, 0);

  const header: string[] = doc.splitTextToSize(toLatin1(comprovante.razaoSocial), CONTENT);
  const address = [comprovante.endereco, comprovante.telefone ? formatPhone(comprovante.telefone) : null].filter(Boolean).join(" · ");

  let y = drawMarca(doc, MARGIN) + 3;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(header, WIDTH / 2, y, { align: "center" });
  y += header.length * 5.5;

  if (address) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    const lines: string[] = doc.splitTextToSize(toLatin1(address), CONTENT);
    doc.text(lines, WIDTH / 2, y, { align: "center" });
    y += lines.length * 3.6;
  }

  y += 2;
  doc.setFontSize(9);
  doc.text("Recibo de pagamento antecipado - Pix", WIDTH / 2, y, { align: "center" });
  y += 4;
  doc.setLineDashPattern([1, 1], 0);
  doc.line(MARGIN, y, WIDTH - MARGIN, y);

  y += 10;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(24);
  doc.text(formatPlaca(comprovante.placa), WIDTH / 2, y, { align: "center" });
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Ticket Nº ${comprovante.sequencial}`, WIDTH / 2, y, { align: "center" });

  y += 8;
  for (const row of rows) {
    doc.setFont("helvetica", "normal");
    doc.text(toLatin1(row.label), MARGIN, y);
    doc.setFont("helvetica", "bold");
    const lines: string[] = doc.splitTextToSize(toLatin1(row.value), CONTENT * 0.55);
    doc.text(lines, WIDTH - MARGIN, y, { align: "right" });
    y += Math.max(1, lines.length) * 4.4 + 1;
  }

  doc.setLineDashPattern([1, 1], 0);
  doc.line(MARGIN, y, WIDTH - MARGIN, y);

  y += 5;
  // QR de saída: o conteúdo é o token da entrada, o mesmo do comprovante.
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("Mostre na saída - PAGO", WIDTH / 2, y, { align: "center" });
  y += 3;
  await drawQr(doc, comprovante.token, (WIDTH - QR_SIZE) / 2, y, QR_SIZE);
  y += QR_SIZE + 5;
  doc.setFontSize(11);
  doc.text(toLatin1(comprovante.token), WIDTH / 2, y, { align: "center" });
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  const aviso: string[] = doc.splitTextToSize(
    pagamento.cobreAte
      ? "Passando do horário liberado, na saída você paga só a diferença."
      : "Não há nada a mais para pagar na saída.",
    CONTENT,
  );
  doc.text(aviso, WIDTH / 2, y, { align: "center" });
  y += aviso.length * 3.6;
  return y + MARGIN;
}

// Monta o recibo do pagamento antecipado por Pix, no mesmo formato de cupom do comprovante.
// A altura depende do conteúdo: mede numa página alta e refaz numa do tamanho exato.
export async function criarReciboPixPdf(comprovante: ComprovanteCliente, pagamento: PagamentoParaRecibo): Promise<jsPDF> {
  const { jsPDF: JsPdf } = await import("jspdf");
  const height = await render(new JsPdf({ unit: "mm", format: [WIDTH, 400] }), comprovante, pagamento);
  const doc = new JsPdf({ unit: "mm", format: [WIDTH, height] });
  await render(doc, comprovante, pagamento);
  return doc;
}

export async function baixarReciboPixPdf(comprovante: ComprovanteCliente, pagamento: PagamentoParaRecibo): Promise<void> {
  const doc = await criarReciboPixPdf(comprovante, pagamento);
  doc.save(`recibo-pix-${comprovante.placa}.pdf`);
}
