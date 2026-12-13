import { describe, expect, it } from "vitest";
import {
  calcularTroco,
  contaDoValor,
  getFormaAntecipadaLabel,
  pagoAntecipado,
  CHAVE_DA_FORMA,
  filtrarFormasAceitas,
  FORMA_DINHEIRO,
  FORMA_PADRAO,
  FORMAS_SAIDA,
  getPagamentoStatus,
  semCobranca,
  sugerirValoresRecebidos,
  valoresIguais,
  valorACobrar,
} from "./saida";
import type { SaidaConsulta } from "@/types/saida";

describe("FORMAS_SAIDA", () => {
  it("oferece Dinheiro, Crédito, Débito e Pix, com Dinheiro como padrão", () => {
    expect(FORMAS_SAIDA.map((forma) => forma.label)).toEqual(["Dinheiro", "Crédito", "Débito", "Pix"]);
    expect(FORMA_PADRAO).toBe(FORMA_DINHEIRO);
  });
});

describe("getPagamentoStatus", () => {
  it("exige a forma de pagamento", () => {
    expect(getPagamentoStatus("", "", 10).canConfirm).toBe(false);
  });

  it("não pede valor recebido fora de Dinheiro", () => {
    const pix = FORMAS_SAIDA.find((forma) => forma.label === "Pix")!.value;
    expect(getPagamentoStatus(pix, "", 10)).toEqual({ canConfirm: true, motivo: undefined });
  });

  it("em Dinheiro, pede o valor recebido quando vazio ou inválido", () => {
    expect(getPagamentoStatus(FORMA_DINHEIRO, "", 10)).toMatchObject({ canConfirm: false, motivo: "Informe o valor recebido." });
    expect(getPagamentoStatus(FORMA_DINHEIRO, "abc", 10).canConfirm).toBe(false);
  });

  it("em Dinheiro, barra valor menor e informa quanto falta", () => {
    const status = getPagamentoStatus(FORMA_DINHEIRO, "7,50", 10);
    expect(status.canConfirm).toBe(false);
    expect(status.motivo).toMatch(/^Faltam R\$\s2,50\.$/);
  });

  it("em Dinheiro, aceita valor igual ou maior", () => {
    expect(getPagamentoStatus(FORMA_DINHEIRO, "10,00", 10).canConfirm).toBe(true);
    expect(getPagamentoStatus(FORMA_DINHEIRO, "20", 10).canConfirm).toBe(true);
  });
});

describe("valorACobrar", () => {
  it("é zero para mensalista, mesmo com valor calculado", () => {
    expect(valorACobrar({ mensalista: true, valor: 12.5 })).toBe(0);
  });

  it("mantém o valor da consulta para avulso, inclusive zero", () => {
    expect(valorACobrar({ mensalista: false, valor: 12.5 })).toBe(12.5);
    expect(valorACobrar({ mensalista: false, valor: 0 })).toBe(0);
  });
});

describe("valores em centavos", () => {
  it("compara sem erro de ponto flutuante", () => {
    expect(valoresIguais(0.1 + 0.2, 0.3)).toBe(true);
    expect(calcularTroco(20, 12.5)).toBe(7.5);
    expect(calcularTroco(5, 12.5)).toBe(0);
  });
});

describe("formas aceitas pela empresa", () => {
  it("cada forma da saída tem uma chave na configuração", () => {
    expect(FORMAS_SAIDA.map((forma) => CHAVE_DA_FORMA[forma.value])).toEqual([
      "dinheiro",
      "cartaoCredito",
      "cartaoDebito",
      "pix",
    ]);
  });

  it("mantém só as formas ligadas, na ordem da saída", () => {
    const aceitas = filtrarFormasAceitas({ dinheiro: false, pix: true, cartaoCredito: true, cartaoDebito: false });
    expect(aceitas.map((forma) => forma.label)).toEqual(["Crédito", "Pix"]);
  });

  it("devolve lista vazia quando tudo está desligado", () => {
    expect(filtrarFormasAceitas({ dinheiro: false, pix: false, cartaoCredito: false, cartaoDebito: false })).toEqual([]);
  });
});

describe("sugerirValoresRecebidos", () => {
  it("sugere as duas próximas notas redondas acima do valor", () => {
    expect(sugerirValoresRecebidos(220)).toEqual([250, 300]);
    expect(sugerirValoresRecebidos(250)).toEqual([300, 400]);
    expect(sugerirValoresRecebidos(20)).toEqual([50, 100]);
    expect(sugerirValoresRecebidos(220.5)).toEqual([250, 300]);
    expect(sugerirValoresRecebidos(1180)).toEqual([1200, 1300]);
  });

  it("nunca sugere valor menor ou igual ao cobrado", () => {
    for (const valor of [0.01, 10, 49.99, 50, 99.99, 100, 220, 999.99]) {
      for (const sugerido of sugerirValoresRecebidos(valor)) {
        expect(sugerido).toBeGreaterThan(valor);
      }
    }
  });

  it("não sugere nada sem cobrança", () => {
    expect(sugerirValoresRecebidos(0)).toEqual([]);
    expect(sugerirValoresRecebidos(Number.NaN)).toEqual([]);
  });
});

describe("semCobranca", () => {
  it("vale para avulso com valor zero", () => {
    expect(semCobranca({ mensalista: false, valor: 0 })).toBe(true);
  });

  it("vale para mensalista, mesmo com valor calculado", () => {
    expect(semCobranca({ mensalista: true, valor: 12.5 })).toBe(true);
  });

  it("não vale para avulso com valor maior que zero", () => {
    expect(semCobranca({ mensalista: false, valor: 0.01 })).toBe(false);
    expect(semCobranca({ mensalista: false, valor: 12.5 })).toBe(false);
  });
});

const base: SaidaConsulta = {
  patioId: 139,
  placa: "OPB7P20",
  categoria: 2,
  modelo: "TERA",
  cor: "VERMELHO",
  codigoTicket: 1,
  sequencial: 9158,
  mensalista: false,
  dataHoraEntrada: "2026-11-26T17:55:10.122655",
  dataHoraSaida: "2026-11-26T19:26:39.7908733",
  minutosPermanencia: 91,
  rotatividadeId: 24,
  rotatividadeDescricao: "teste preço 1",
  regra: 3,
  faixaMinutosLimite: 120,
  horasAdicionais: 0,
  valor: 5,
  valorCalculado: 10,
  valorPermanencia: 10,
  valorServicos: 0,
  valorAntecipado: 5,
  formaPagamentoAntecipado: 2,
  dataHoraAntecipado: "2026-11-26T18:22:04.671161",
};

describe("pagoAntecipado", () => {
  it("devolve valor, forma e data quando houve pagamento antecipado", () => {
    expect(pagoAntecipado(base)).toEqual({ valor: 5, forma: 2, dataHora: "2026-11-26T18:22:04.671161" });
  });

  it.each([
    ["zero", { valorAntecipado: 0 }],
    ["nulo", { valorAntecipado: null }],
    ["ausente", { valorAntecipado: undefined }],
    ["negativo", { valorAntecipado: -1 }],
    ["NaN", { valorAntecipado: Number.NaN }],
    ["de mensalista", { mensalista: true }],
  ])("devolve null com valor antecipado %s", (_nome, alteracao) => {
    expect(pagoAntecipado({ ...base, ...alteracao })).toBeNull();
  });

  it("aceita forma e data ausentes", () => {
    expect(pagoAntecipado({ ...base, formaPagamentoAntecipado: null, dataHoraAntecipado: null })).toEqual({ valor: 5, forma: null, dataHora: null });
  });
});

describe("getFormaAntecipadaLabel", () => {
  it("usa o nome das formas conhecidas", () => {
    expect(getFormaAntecipadaLabel(2)).toBe("Pix");
    expect(getFormaAntecipadaLabel(1)).toBe("Dinheiro");
  });

  it.each([null, undefined, 99])("trata %s como outra forma", (forma) => {
    expect(getFormaAntecipadaLabel(forma)).toBe("Outra forma");
  });
});

describe("contaDoValor", () => {
  it("explica o valor: permanência menos o pago antecipado", () => {
    expect(contaDoValor(base)).toEqual([
      { rotulo: "Valor total", valor: 10 },
      { rotulo: "Pago antecipado", valor: 5, desconto: true },
    ]);
  });

  it("com serviços, separa permanência e serviços", () => {
    const conta = contaDoValor({ ...base, valor: 25, valorCalculado: 30, valorPermanencia: 10, valorServicos: 20 });
    expect(conta).toEqual([
      { rotulo: "Permanência", valor: 10 },
      { rotulo: "Serviços", valor: 20 },
      { rotulo: "Pago antecipado", valor: 5, desconto: true },
    ]);
  });

  it("com serviços que não somam ao total, mostra uma linha de total", () => {
    const conta = contaDoValor({ ...base, valor: 25, valorCalculado: 30, valorPermanencia: 5, valorServicos: 20 });
    expect(conta?.[0]).toEqual({ rotulo: "Valor total", valor: 30 });
  });

  it("sem valorCalculado, o devido é o valor a cobrar mais o pago antecipado", () => {
    const conta = contaDoValor({ ...base, valorCalculado: null });
    expect(conta?.[0]).toEqual({ rotulo: "Valor total", valor: 10 });
  });

  it("totalmente pago: a conta fecha em zero", () => {
    const conta = contaDoValor({ ...base, valor: 0, valorAntecipado: 10 });
    expect(conta).toEqual([
      { rotulo: "Valor total", valor: 10 },
      { rotulo: "Pago antecipado", valor: 10, desconto: true },
    ]);
  });

  it("devolve null quando a conta não fecha com o valor a cobrar", () => {
    expect(contaDoValor({ ...base, valor: 4 })).toBeNull();
  });

  it("devolve null sem pagamento antecipado", () => {
    expect(contaDoValor({ ...base, valorAntecipado: null })).toBeNull();
  });

  it("compara em centavos, sem erro de ponto flutuante", () => {
    expect(contaDoValor({ ...base, valor: 0.3, valorCalculado: 0.6, valorAntecipado: 0.3, valorPermanencia: 0.6 })).not.toBeNull();
  });
});

describe("valorACobrar com pagamento antecipado", () => {
  it("continua sendo o valor que o sistema manda cobrar", () => {
    expect(valorACobrar(base)).toBe(5);
    expect(semCobranca(base)).toBe(false);
    expect(semCobranca({ ...base, valor: 0 })).toBe(true);
  });
});
