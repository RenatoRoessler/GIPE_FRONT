import { describe, expect, it } from "vitest";
import type { FaixaAntecipado } from "@/types/recebimentoAntecipado";
import { FORMAS_SAIDA } from "../saida";
import {
  faixaPadrao,
  formaPadrao,
  rotuloDoPeriodo,
  rotuloLongoDoPeriodo,
  textoBotao,
  textoLimite,
} from "./recebimentoAntecipado";

const faixa = (minutos: number, extra: Partial<FaixaAntecipado> = {}): FaixaAntecipado => ({
  minutos,
  valor: minutos / 6,
  diaria: false,
  horaLimite: "19:20",
  proximoDia: false,
  ...extra,
});

const forma = (label: string) => FORMAS_SAIDA.find((item) => item.label === label)!;
const semEspacoEspecial = (texto: string) => texto.replace(/\u00a0/g, " ");

describe("rotuloDoPeriodo", () => {
  it("escreve horas cheias, horas e minutos e a diária", () => {
    expect(rotuloDoPeriodo(faixa(60))).toBe("1h");
    expect(rotuloDoPeriodo(faixa(120))).toBe("2h");
    expect(rotuloDoPeriodo(faixa(90))).toBe("1h30");
    expect(rotuloDoPeriodo(faixa(45))).toBe("45min");
    expect(rotuloDoPeriodo(faixa(720, { diaria: true }))).toBe("Diária");
  });
});

describe("rotuloLongoDoPeriodo", () => {
  it("escreve o período por extenso", () => {
    expect(rotuloLongoDoPeriodo(faixa(60))).toBe("Até 1 hora");
    expect(rotuloLongoDoPeriodo(faixa(120))).toBe("Até 2 horas");
    expect(rotuloLongoDoPeriodo(faixa(90))).toBe("Até 1 hora 30 min");
    expect(rotuloLongoDoPeriodo(faixa(30))).toBe("Até 30 min");
    expect(rotuloLongoDoPeriodo(faixa(720, { diaria: true }))).toBe("Diária");
  });
});

describe("textoLimite", () => {
  it("diz até que horas o cliente pode sair e, quando cai no outro dia, de amanhã", () => {
    expect(textoLimite({ horaLimite: "19:20", proximoDia: false })).toBe("Pode sair até 19:20");
    expect(textoLimite({ horaLimite: "05:20", proximoDia: true })).toBe("Pode sair até 05:20 de amanhã");
  });
});

describe("faixaPadrao", () => {
  it("escolhe a faixa de 2h quando existe", () => {
    expect(faixaPadrao([faixa(60), faixa(120), faixa(180)])?.minutos).toBe(120);
  });

  it("escolhe a mais próxima de 2h quando não há faixa de 2h", () => {
    expect(faixaPadrao([faixa(60), faixa(180), faixa(240)])?.minutos).toBe(60);
    expect(faixaPadrao([faixa(30), faixa(150), faixa(720, { diaria: true })])?.minutos).toBe(150);
  });

  it("no empate escolhe a menor", () => {
    expect(faixaPadrao([faixa(90), faixa(150)])?.minutos).toBe(90);
  });

  it("funciona com uma só faixa e devolve nulo sem faixas", () => {
    expect(faixaPadrao([faixa(720, { diaria: true })])?.minutos).toBe(720);
    expect(faixaPadrao([])).toBeNull();
  });
});

describe("formaPadrao", () => {
  it("prefere Pix quando a empresa aceita", () => {
    expect(formaPadrao([forma("Dinheiro"), forma("Pix"), forma("Crédito")])).toBe(forma("Pix").value);
  });

  it("sem Pix, usa a primeira forma aceita", () => {
    expect(formaPadrao([forma("Crédito"), forma("Dinheiro")])).toBe(forma("Crédito").value);
  });

  it("devolve nulo sem formas", () => {
    expect(formaPadrao([])).toBeNull();
  });
});

describe("textoBotao", () => {
  it("diz o valor e a forma escolhidos", () => {
    expect(semEspacoEspecial(textoBotao(10, forma("Pix").value))).toBe("Receber R$ 10,00 no Pix");
    expect(semEspacoEspecial(textoBotao(15, forma("Dinheiro").value))).toBe("Receber R$ 15,00 em dinheiro");
    expect(semEspacoEspecial(textoBotao(18, forma("Crédito").value))).toBe("Receber R$ 18,00 no crédito");
    expect(semEspacoEspecial(textoBotao(18, forma("Débito").value))).toBe("Receber R$ 18,00 no débito");
  });

  it("omite a forma desconhecida", () => {
    expect(semEspacoEspecial(textoBotao(10, "99"))).toBe("Receber R$ 10,00");
  });
});
