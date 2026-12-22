import { describe, expect, it } from "vitest";
import type { NotaFiscal } from "@/types/notaFiscal";
import { ABAS, abaUrl, parseAba } from "./aba";
import { casaBusca, ehAtrasada, filtrarPendentes, ordenarLancadas, ordenarPendentes, periodoDoFiltro, podeDesfazer, possivelDuplicada, resumirNotas, rotuloIdade, textoCopiar, textoResumo, tituloNota } from "./notas";

function nota(extra: Partial<NotaFiscal> = {}): NotaFiscal {
  return {
    notaFiscalId: null,
    valor: null,
    dataSolicitacao: null,
    dataLancamento: null,
    documento: null,
    nome: null,
    email: null,
    placa: null,
    servico: null,
    descricaoFormaPagamento: null,
    numeroNfse: null,
    chaveAcesso: null,
    codigoVerificacao: null,
    dataEmissaoNfse: null,
    possuiPdf: false,
    nfseEmissaoGuid: null,
    ...extra,
  };
}

describe("ordenarPendentes", () => {
  it("as que esperam há mais tempo vêm primeiro; sem data vai para o fim", () => {
    const ordenadas = ordenarPendentes([
      nota({ notaFiscalId: 3, dataSolicitacao: "2026-10-22T10:00:00" }),
      nota({ notaFiscalId: 9 }),
      nota({ notaFiscalId: 1, dataSolicitacao: "2026-10-20T08:00:00" }),
    ]);
    expect(ordenadas.map((item) => item.notaFiscalId)).toEqual([1, 3, 9]);
  });

  it("não altera a lista original", () => {
    const original = [nota({ notaFiscalId: 2, dataSolicitacao: "2026-10-22" }), nota({ notaFiscalId: 1, dataSolicitacao: "2026-10-20" })];
    ordenarPendentes(original);
    expect(original.map((item) => item.notaFiscalId)).toEqual([2, 1]);
  });
});

describe("ordenarLancadas", () => {
  it("as mais recentes vêm primeiro, pelo lançamento (ou pela solicitação, quando falta)", () => {
    const ordenadas = ordenarLancadas([
      nota({ notaFiscalId: 1, dataLancamento: "2026-10-10T10:00:00" }),
      nota({ notaFiscalId: 2, dataSolicitacao: "2026-10-15T10:00:00" }),
      nota({ notaFiscalId: 3, dataLancamento: "2026-10-20T10:00:00" }),
      nota({ notaFiscalId: 4 }),
    ]);
    expect(ordenadas.map((item) => item.notaFiscalId)).toEqual([3, 2, 1, 4]);
  });
});

describe("resumirNotas", () => {
  it("conta as notas e soma os valores em reais, sem erro de ponto flutuante", () => {
    expect(resumirNotas([nota({ valor: 0.1 }), nota({ valor: 0.2 }), nota({ valor: 15100 })])).toEqual({ quantidade: 3, total: 15100.3 });
  });

  it("nota sem valor entra na contagem, não na soma", () => {
    expect(resumirNotas([nota({ valor: 10 }), nota()])).toEqual({ quantidade: 2, total: 10 });
  });

  it("lista vazia", () => {
    expect(resumirNotas([])).toEqual({ quantidade: 0, total: 0 });
  });
});

const HOJE = new Date(2026, 11, 22, 15, 0);

describe("idade e atraso", () => {
  it("conta dias de calendário, não horas", () => {
    expect(rotuloIdade(nota({ dataSolicitacao: "2026-12-22T00:01:00" }), HOJE)).toBe("hoje");
    expect(rotuloIdade(nota({ dataSolicitacao: "2026-12-21T23:59:00" }), HOJE)).toBe("ontem");
    expect(rotuloIdade(nota({ dataSolicitacao: "2026-12-18T10:12:02" }), HOJE)).toBe("há 4 dias");
    expect(rotuloIdade(nota(), HOJE)).toBeNull();
  });

  it("atrasada é 2 dias ou mais", () => {
    expect(ehAtrasada(nota({ dataSolicitacao: "2026-12-21T10:00:00" }), HOJE)).toBe(false);
    expect(ehAtrasada(nota({ dataSolicitacao: "2026-12-20T23:00:00" }), HOJE)).toBe(true);
  });
});

describe("busca e filtros", () => {
  const maria = nota({ notaFiscalId: 1, nome: "Maria Conceição", documento: "52998224725", placa: "HZB5188", servico: "Lavagem", email: "m@x.co", dataSolicitacao: "2026-12-18T10:00:00" });
  const joao = nota({ notaFiscalId: 2, email: "joao@x.co", servico: "Estacionamento", dataSolicitacao: "2026-12-22T09:00:00", numeroNfse: "1042" });

  it("ignora caixa e acento e olha placa, nome, e-mail, serviço e número", () => {
    expect(casaBusca(maria, "conceicao")).toBe(true);
    expect(casaBusca(maria, "hzb")).toBe(true);
    expect(casaBusca(maria, "LAVAGEM")).toBe(true);
    expect(casaBusca(joao, "1042")).toBe(true);
    expect(casaBusca(joao, "maria")).toBe(false);
  });

  it("documento casa pelos dígitos, mesmo digitado com máscara", () => {
    expect(casaBusca(maria, "529.982")).toBe(true);
    expect(casaBusca(maria, "982.247")).toBe(true);
    expect(casaBusca(maria, "529.983")).toBe(false);
  });

  it("filtros das pendentes", () => {
    const lista = [maria, joao];
    expect(filtrarPendentes(lista, "todas", "", HOJE)).toHaveLength(2);
    expect(filtrarPendentes(lista, "sem-documento", "", HOJE)).toEqual([joao]);
    expect(filtrarPendentes(lista, "atrasadas", "", HOJE)).toEqual([maria]);
    expect(filtrarPendentes(lista, "todas", "joao", HOJE)).toEqual([joao]);
  });

  it("atalhos de período das lançadas", () => {
    expect(periodoDoFiltro("mes", HOJE)).toEqual({ de: "2026-12-01", ate: "2026-12-22" });
    expect(periodoDoFiltro("mes-passado", HOJE)).toEqual({ de: "2026-11-01", ate: "2026-11-30" });
  });
});

describe("possivelDuplicada", () => {
  const base = { email: "a@x.co", placa: "ABC1D23", valor: 95, dataSolicitacao: "2026-12-22T10:12:00" };

  it("mesmo cliente, placa e valor com minutos de diferença", () => {
    const a = nota({ ...base, notaFiscalId: 1 });
    const b = nota({ ...base, notaFiscalId: 2, dataSolicitacao: "2026-12-22T10:15:00" });
    expect(possivelDuplicada(a, [a, b])).toBe(true);
    expect(possivelDuplicada(b, [a, b])).toBe(true);
  });

  it("não é duplicada com muito tempo, outro valor, outra placa ou nota já lançada", () => {
    const a = nota({ ...base, notaFiscalId: 1 });
    expect(possivelDuplicada(a, [a, nota({ ...base, notaFiscalId: 2, dataSolicitacao: "2026-12-22T11:12:00" })])).toBe(false);
    expect(possivelDuplicada(a, [a, nota({ ...base, notaFiscalId: 2, valor: 96 })])).toBe(false);
    expect(possivelDuplicada(a, [a, nota({ ...base, notaFiscalId: 2, placa: null })])).toBe(false);
    expect(possivelDuplicada(a, [a, nota({ ...base, notaFiscalId: 2, dataLancamento: "2026-12-22T10:14:00" })])).toBe(false);
  });
});

describe("podeDesfazer, tituloNota e textoCopiar", () => {
  it("só lançamento manual volta a Pendente", () => {
    expect(podeDesfazer(nota({ dataLancamento: "2026-12-22T10:00:00" }))).toBe(true);
    expect(podeDesfazer(nota({ dataLancamento: "2026-12-22T10:00:00", nfseEmissaoGuid: "g" }))).toBe(false);
    expect(podeDesfazer(nota())).toBe(false);
  });

  it("título com placa e serviço, ou só o que houver", () => {
    expect(tituloNota(nota({ placa: "HZB5188", servico: "Lavagem" }))).toBe("HZB-5188 · Lavagem");
    expect(tituloNota(nota({ servico: "Mensalidade" }))).toBe("Mensalidade");
    expect(tituloNota(nota())).toBe("Pedido de nota");
  });

  it("texto para emitir usa o nome e documento do formulário", () => {
    const texto = textoCopiar(nota({ email: "m@x.co", servico: "Lavagem", valor: 95 }), "Maria", "52998224725");
    expect(texto).toContain("Tomador: Maria");
    expect(texto).toContain("CPF/CNPJ: 529.982.247-25");
    expect(texto).toContain("E-mail: m@x.co");
    expect(textoCopiar(nota(), "", "")).toContain("Tomador: não informado");
  });
});

describe("textoResumo", () => {
  it("usa singular e plural", () => {
    expect(textoResumo({ quantidade: 1 }, "pendentes")).toBe("1 nota pendente");
    expect(textoResumo({ quantidade: 3 }, "pendentes")).toBe("3 notas pendentes");
    expect(textoResumo({ quantidade: 1 }, "lancadas")).toBe("1 nota lançada no período");
    expect(textoResumo({ quantidade: 0 }, "lancadas")).toBe("0 notas lançadas no período");
  });
});

describe("abas da tela", () => {
  it("as pendentes são a aba padrão e valores desconhecidos caem nela", () => {
    expect(parseAba(null)).toBe("pendentes");
    expect(parseAba("lancadas")).toBe("lancadas");
    expect(parseAba("outra")).toBe("pendentes");
  });

  it("cada aba tem o seu endereço, e a padrão fica sem parâmetro", () => {
    expect(abaUrl("pendentes")).toBe("/notas-fiscais");
    expect(abaUrl("lancadas")).toBe("/notas-fiscais?aba=lancadas");
    expect(ABAS.map((aba) => aba.label)).toEqual(["Pendentes", "Lançadas"]);
  });
});
