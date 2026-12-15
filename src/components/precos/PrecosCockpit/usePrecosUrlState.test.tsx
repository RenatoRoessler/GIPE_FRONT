import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const nav = vi.hoisted(() => ({
  params: new URLSearchParams(),
  replace: vi.fn(),
  push: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: nav.replace, push: nav.push }),
  useSearchParams: () => nav.params,
}));

import { usePrecosUrlState } from "./usePrecosUrlState";

function irPara(url: string) {
  nav.params = new URLSearchParams(url.includes("?") ? url.split("?")[1] : "");
}

beforeEach(() => {
  nav.replace.mockReset();
  nav.push.mockReset();
  irPara("/precos");
});

describe("usePrecosUrlState: leitura", () => {
  it("endereço limpo significa lista, vigentes e sem tipo escolhido", () => {
    const { result } = renderHook(() => usePrecosUrlState());
    expect(result.current).toMatchObject({ tipo: null, situacao: "vigente", preco: null, salvo: null });
  });

  it("lê os quatro parâmetros", () => {
    irPara("/precos?preco=7&tipo=evento&situacao=agendada&salvo=criado");
    const { result } = renderHook(() => usePrecosUrlState());
    expect(result.current).toMatchObject({ tipo: "evento", situacao: "agendada", preco: 7, salvo: "criado" });
  });

  it.each([
    ["situacao=qualquer", { situacao: "vigente" }],
    ["situacao=todas", { situacao: "vigente" }],
    ["tipo=xpto", { tipo: null }],
    ["preco=abc", { preco: null }],
    ["preco=1a", { preco: null }],
    ["preco=0", { preco: null }],
    ["preco=-3", { preco: null }],
    ["salvo=outro", { salvo: null }],
  ])("ignora o valor inválido de %s", (query, esperado) => {
    irPara(`/precos?${query}`);
    const { result } = renderHook(() => usePrecosUrlState());
    expect(result.current).toMatchObject(esperado);
  });
});

describe("usePrecosUrlState: escrita", () => {
  it("trocar o tipo mantém a situação e escreve no endereço sem criar histórico", () => {
    irPara("/precos?situacao=agendada");
    const { result } = renderHook(() => usePrecosUrlState());
    result.current.setTipo("evento");
    expect(nav.replace).toHaveBeenCalledWith("/precos?tipo=evento&situacao=agendada", { scroll: false });
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("voltar à situação padrão tira o parâmetro do endereço", () => {
    irPara("/precos?tipo=convenio&situacao=agendada");
    const { result } = renderHook(() => usePrecosUrlState());
    result.current.setSituacao("vigente");
    expect(nav.replace).toHaveBeenCalledWith("/precos?tipo=convenio", { scroll: false });
  });

  it("abrir uma tabela cria entrada no histórico e mantém tipo e situação", () => {
    irPara("/precos?tipo=convenio&situacao=agendada");
    const { result } = renderHook(() => usePrecosUrlState());
    result.current.abrir(4);
    expect(nav.push).toHaveBeenCalledWith("/precos?preco=4&tipo=convenio&situacao=agendada", { scroll: false });
  });

  it("abrir sem histórico substitui a entrada e preserva o aviso de salvo", () => {
    irPara("/precos?salvo=criado");
    const { result } = renderHook(() => usePrecosUrlState());
    result.current.abrirSemHistorico(9);
    expect(nav.replace).toHaveBeenCalledWith("/precos?preco=9&salvo=criado", { scroll: false });
  });

  it("voltar para a lista tira a tabela e o aviso, e mantém tipo e situação", () => {
    irPara("/precos?preco=4&tipo=convenio&situacao=agendada&salvo=atualizado");
    const { result } = renderHook(() => usePrecosUrlState());
    result.current.voltarParaLista();
    expect(nav.replace).toHaveBeenCalledWith("/precos?tipo=convenio&situacao=agendada", { scroll: false });
  });

  it("limpar o aviso mantém a tabela aberta", () => {
    irPara("/precos?preco=4&salvo=atualizado");
    const { result } = renderHook(() => usePrecosUrlState());
    result.current.limparSalvo();
    expect(nav.replace).toHaveBeenCalledWith("/precos?preco=4", { scroll: false });
  });
});
