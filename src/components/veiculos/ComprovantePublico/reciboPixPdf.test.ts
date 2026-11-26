import { describe, expect, it } from "vitest";
import type { ComprovanteCliente } from "@/types/veiculo";
import { criarReciboPixPdf } from "./reciboPixPdf";

const comprovante: ComprovanteCliente = {
  cnpj: "66326569000150",
  razaoSocial: "Estacionamento Central",
  endereco: "Avenida Sete de Setembro, 123",
  telefone: "54996384949",
  placa: "LWJ2686",
  modelo: "Fusca",
  cor: "PRATA",
  categoriaId: 2,
  categoriaDescricao: "Carro pequeno",
  dataHoraEntrada: "2026-10-17T10:06:06.2094",
  dataHoraConsulta: "2026-10-17T11:11:21.3565059",
  minutosPermanencia: 65,
  permanencia: "1h 5min",
  sequencial: 7888,
  token: "227SUSYV",
  valorAtual: 12.5,
};

const pagamento = { valor: 12.5, cobreAte: "2026-10-17T12:26:00", pagoEm: "2026-10-17T11:15:00", idPix: "E2E123" };

describe("criarReciboPixPdf", () => {
  it("gera um PDF de uma página, no formato de cupom", async () => {
    const doc = await criarReciboPixPdf(comprovante, pagamento);
    const bytes = new Uint8Array(doc.output("arraybuffer"));
    expect(String.fromCharCode(...bytes.slice(0, 5))).toBe("%PDF-");
    expect(doc.getNumberOfPages()).toBe(1);
    expect(doc.internal.pageSize.getWidth()).toBe(80);
    expect(doc.internal.pageSize.getHeight()).toBeLessThan(220);
  });

  it("traz empresa, forma Pix, valor, id do Pix e o token do ticket", async () => {
    const doc = await criarReciboPixPdf(comprovante, pagamento);
    const conteudo = doc.output();
    expect(conteudo).toContain("(murel) Tj");
    expect(conteudo).toContain("(Estacionamento Central) Tj");
    expect(conteudo).toContain("(Recibo de pagamento antecipado - Pix) Tj");
    expect(conteudo).toContain("(E2E123) Tj");
    expect(conteudo).toContain("(227SUSYV) Tj");
    expect(conteudo).toContain("(Pix) Tj");
    expect(conteudo).toContain("Passando do horário liberado");
  });

  it("sem horário limite, não fala em diferença; sem a hora do pagamento e sem id, omite as linhas", async () => {
    const doc = await criarReciboPixPdf(comprovante, { valor: 12.5, cobreAte: null, pagoEm: null, idPix: null });
    const conteudo = doc.output();
    expect(conteudo).toContain("Sem horário limite");
    expect(conteudo).toContain("Não há nada a mais para pagar na saída.");
    expect(conteudo).not.toContain("(Pago em) Tj");
    expect(conteudo).not.toContain("(ID Pix) Tj");
  });

  it("aceita campos vazios do estacionamento sem quebrar", async () => {
    const doc = await criarReciboPixPdf({ ...comprovante, telefone: null, endereco: null }, pagamento);
    expect(doc.getNumberOfPages()).toBe(1);
  });
});
