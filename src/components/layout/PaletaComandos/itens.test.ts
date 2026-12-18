import { describe, expect, it } from "vitest";
import type { PatioVeiculo } from "@/types/patio";
import { montarItens, normalizar } from "./itens";

const veiculo = (placa: string, patioId: number, modelo: string | null = "Onix"): PatioVeiculo =>
  ({ patioId, placa, modelo, categoria: 2, cor: null, mensalista: false, minutosPermanencia: 5, permanencia: "5min" }) as PatioVeiculo;

const rotulos = (itens: ReturnType<typeof montarItens>) => itens.map((item) => item.rotulo);

describe("normalizar", () => {
  it("tira acento, caixa e hífen", () => {
    expect(normalizar("  Conferência  de-Pátio ")).toBe("conferencia de patio");
  });
});

describe("montarItens", () => {
  it("sem busca traz as ações e as telas do perfil, nessa ordem", () => {
    const itens = montarItens(4, "");

    expect(itens.map((item) => item.grupo)).toEqual(["Ações", "Ações", "Telas", "Telas", "Telas", "Telas", "Telas"]);
    expect(rotulos(itens).slice(0, 2)).toEqual(["Entrada de veículo", "Saída de veículo"]);
    expect(rotulos(itens)).toContain("Caixa");
  });

  it("só oferece o que o perfil pode abrir", () => {
    expect(rotulos(montarItens(8, ""))).not.toContain("Entrada de veículo");
    expect(rotulos(montarItens(8, ""))).toContain("Faturas");
    expect(rotulos(montarItens(4, ""))).not.toContain("Faturas");
    expect(montarItens(null, "")).toEqual([]);
  });

  it("filtra as telas pelo nome, sem acento e em qualquer ordem das palavras", () => {
    expect(rotulos(montarItens(1, "conferencia"))).toEqual(["Conferência de pátio"]);
    expect(rotulos(montarItens(1, "patio conf"))).toEqual(["Conferência de pátio"]);
    expect(rotulos(montarItens(1, "zzz"))).toEqual([]);
  });

  it("cada tela diz de que grupo do menu é e leva ao seu endereço", () => {
    const [fatura] = montarItens(1, "faturas");

    expect(fatura).toMatchObject({ grupo: "Telas", rotulo: "Faturas", apoio: "Dinheiro", acao: { tipo: "ir", href: "/faturas" } });
  });

  it("a placa digitada acha veículos do pátio, que vêm antes de tudo e levam ao ticket", () => {
    const itens = montarItens(4, "hzb", [veiculo("HZB5188", 7), veiculo("ABC1D23", 8)]);

    expect(itens[0]).toMatchObject({ grupo: "Veículos", rotulo: "HZB5188", apoio: "Onix", acao: { tipo: "ir", href: "/patio/7" } });
    expect(itens.filter((item) => item.grupo === "Veículos")).toHaveLength(1);
  });

  it("aceita a placa com hífen e em minúsculas", () => {
    expect(rotulos(montarItens(4, "hzb-51", [veiculo("HZB5188", 7)]))[0]).toBe("HZB5188");
  });

  it("uma letra só não procura veículo", () => {
    expect(montarItens(4, "h", [veiculo("HZB5188", 7)]).some((item) => item.grupo === "Veículos")).toBe(false);
  });

  it("limita a oito resultados", () => {
    expect(montarItens(1, "").length).toBeLessThanOrEqual(8);
  });
});
