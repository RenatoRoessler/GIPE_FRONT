import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PERFIL_USUARIO, type PerfilUsuario } from "@/types/usuario";
import { AREA, areaDaRota, podeAcessar, ROTAS_SEM_AREA, type Area } from "./permissoes";

const { Administrador, Gerente, Caixa, Manobrista, Financeiro, Lavador, AdministradorConveniada, GerenteConveniada, UsuarioConveniada } =
  PERFIL_USUARIO;

const TODOS: PerfilUsuario[] = [Administrador, Gerente, Caixa, Manobrista, Financeiro, Lavador, AdministradorConveniada, GerenteConveniada, UsuarioConveniada];

const PERMITIDOS: Record<Area, PerfilUsuario[]> = {
  [AREA.Inicio]: [Administrador],
  [AREA.Patio]: [Administrador, Gerente, Caixa, Manobrista],
  [AREA.Balcao]: [Caixa, Manobrista],
  [AREA.Caixa]: [Administrador, Gerente, Caixa, Manobrista],
  [AREA.CaixaSangria]: [Administrador, Gerente, Caixa],
  [AREA.CaixaHistorico]: [Administrador, Gerente],
  [AREA.Precos]: [Administrador, Gerente],
  [AREA.Mensalistas]: [Administrador, Gerente],
  [AREA.Conveniadas]: [Administrador],
  [AREA.Faturas]: [Administrador, Gerente, Financeiro],
  [AREA.NotasFiscais]: [Administrador, Gerente, Financeiro],
  [AREA.Financeiro]: [Administrador, Gerente, Financeiro],
  [AREA.Empresa]: [Administrador],
  [AREA.Configuracoes]: [Administrador, Gerente],
  [AREA.Recebimento]: [Administrador],
  [AREA.Implantacao]: [Administrador],
  [AREA.Usuarios]: [Administrador],
  [AREA.QuadroChaves]: [Administrador, Gerente],
  [AREA.Carimbo]: [AdministradorConveniada, GerenteConveniada, UsuarioConveniada],
  [AREA.PatioConveniada]: [AdministradorConveniada, GerenteConveniada, UsuarioConveniada],
  [AREA.Servicos]: [Administrador, Gerente, Caixa, Manobrista, Lavador],
  [AREA.ServicosFila]: [Caixa, Manobrista, Lavador],
  [AREA.ServicosCatalogoConsulta]: [Administrador, Gerente],
  [AREA.ServicosCatalogo]: [Administrador, Gerente],
  [AREA.ServicosPatio]: [Administrador, Gerente, Caixa, Manobrista],
};

describe("podeAcessar", () => {
  for (const area of Object.values(AREA)) {
    for (const perfil of TODOS) {
      const esperado = PERMITIDOS[area].includes(perfil);
      it(`${area} ${esperado ? "libera" : "bloqueia"} o perfil ${perfil}`, () => {
        expect(podeAcessar(perfil, area)).toBe(esperado);
      });
    }
  }

  it("sem perfil conhecido não libera nenhuma área", () => {
    for (const area of Object.values(AREA)) {
      expect(podeAcessar(null, area)).toBe(false);
      expect(podeAcessar(undefined, area)).toBe(false);
    }
  });

  it("a Visão Geral é só do Administrador por padrão, e a permissão por módulo pode liberá-la a outro perfil", () => {
    expect(podeAcessar(Administrador, AREA.Inicio)).toBe(true);
    for (const perfil of [Gerente, Caixa, Manobrista, Financeiro, Lavador]) {
      expect(podeAcessar(perfil, AREA.Inicio)).toBe(false);
    }
    expect(podeAcessar(Gerente, AREA.Inicio, { [AREA.Inicio]: [Administrador, Gerente] })).toBe(true);
    expect(podeAcessar(Administrador, AREA.Inicio, { [AREA.Inicio]: [Gerente] })).toBe(false);
  });

  it("a permissão por módulo substitui a regra padrão da área", () => {
    expect(podeAcessar(Manobrista, AREA.Precos, { [AREA.Precos]: [Manobrista] })).toBe(true);
    expect(podeAcessar(Administrador, AREA.Precos, { [AREA.Precos]: [Manobrista] })).toBe(false);
    expect(podeAcessar(Gerente, AREA.Precos, { [AREA.Empresa]: [Manobrista] })).toBe(true);
  });
});

describe("areaDaRota", () => {
  it("mapeia a rota e as rotas filhas", () => {
    expect(areaDaRota("/dashboard")).toBe(AREA.Inicio);
    expect(areaDaRota("/precos")).toBe(AREA.Precos);
    expect(areaDaRota("/conferencia-patio")).toBe(AREA.Patio);
    expect(areaDaRota("/conferencia-patio/resumo")).toBe(AREA.Patio);
    expect(areaDaRota("/precos/novo")).toBe(AREA.Precos);
    expect(areaDaRota("/precos/123/editar")).toBe(AREA.Precos);
    expect(areaDaRota("/minha-empresa")).toBe(AREA.Empresa);
    expect(areaDaRota("/minha-empresa/nova")).toBe(AREA.Empresa);
    expect(areaDaRota("/configuracoes")).toBe(AREA.Configuracoes);
    expect(areaDaRota("/usuarios")).toBe(AREA.Usuarios);
    expect(areaDaRota("/empresas-conveniadas")).toBe(AREA.Conveniadas);
    expect(areaDaRota("/empresas-conveniadas/nova")).toBe(AREA.Conveniadas);
    expect(areaDaRota("/faturas")).toBe(AREA.Faturas);
    expect(areaDaRota("/faturas/12")).toBe(AREA.Faturas);
    expect(areaDaRota("/notas-fiscais")).toBe(AREA.NotasFiscais);
    expect(areaDaRota("/financeiro")).toBe(AREA.Financeiro);
    expect(areaDaRota("/financeiro/qualquer")).toBe(AREA.Financeiro);
    expect(areaDaRota("/quadros-chaves")).toBe(AREA.QuadroChaves);
    expect(areaDaRota("/quadros-chaves/novo")).toBe(AREA.QuadroChaves);
    expect(areaDaRota("/carimbo")).toBe(AREA.Carimbo);
    expect(areaDaRota("/carimbo/qualquer")).toBe(AREA.Carimbo);
    expect(areaDaRota("/patio-conveniada")).toBe(AREA.PatioConveniada);
    expect(areaDaRota("/patio-conveniada/qualquer")).toBe(AREA.PatioConveniada);
    expect(areaDaRota("/servicos")).toBe(AREA.ServicosFila);
    expect(areaDaRota("/servicos/qualquer")).toBe(AREA.ServicosFila);
    expect(areaDaRota("/servicos/catalogo")).toBe(AREA.ServicosCatalogoConsulta);
    expect(areaDaRota("/servicos/catalogo/qualquer")).toBe(AREA.ServicosCatalogoConsulta);
    expect(areaDaRota("/servicos/catalogos")).toBe(AREA.ServicosFila);
  });

  it("o histórico de caixas é uma área própria, o resto do caixa não", () => {
    expect(areaDaRota("/caixa")).toBe(AREA.Caixa);
    expect(areaDaRota("/caixa/historico")).toBe(AREA.CaixaHistorico);
    expect(areaDaRota("/caixa/historico/12")).toBe(AREA.CaixaHistorico);
    expect(areaDaRota("/caixa/historicos")).toBe(AREA.Caixa);
    expect(areaDaRota("/caixa/movimentos")).toBe(AREA.Caixa);
  });

  it("rotas abertas não têm área", () => {
    expect(areaDaRota("/usuario/editar")).toBeNull();
    expect(areaDaRota("/usuario")).toBeNull();
    expect(areaDaRota("/acesso-negado")).toBeNull();
  });

  it("não confunde prefixos parecidos", () => {
    expect(areaDaRota("/usuarioX")).toBeNull();
    expect(areaDaRota("/caixas")).toBeNull();
    expect(areaDaRota("/usuario")).toBeNull();
  });
});

describe("rotas da área logada", () => {
  it("toda pasta de src/app/(app) tem área ou está na lista de rotas abertas", () => {
    const pasta = join(process.cwd(), "src", "app", "(app)");
    const rotas = readdirSync(pasta, { withFileTypes: true })
      .filter((entrada) => entrada.isDirectory())
      .map((entrada) => `/${entrada.name}`);

    const semDestino = rotas.filter((rota) => areaDaRota(rota) === null && !(ROTAS_SEM_AREA as readonly string[]).includes(rota));
    expect(semDestino).toEqual([]);
  });
});

describe("Faturas", () => {
  it("por padrão é de Administrador, Gerente e Financeiro", () => {
    expect(podeAcessar(Administrador, AREA.Faturas)).toBe(true);
    expect(podeAcessar(Gerente, AREA.Faturas)).toBe(true);
    expect(podeAcessar(Financeiro, AREA.Faturas)).toBe(true);
    expect(podeAcessar(Caixa, AREA.Faturas)).toBe(false);
    expect(podeAcessar(AdministradorConveniada, AREA.Faturas)).toBe(false);
  });

  it("a permissão por módulo substitui o padrão", () => {
    const overrides = { [AREA.Faturas]: [Caixa] };

    expect(podeAcessar(Caixa, AREA.Faturas, overrides)).toBe(true);
    expect(podeAcessar(Financeiro, AREA.Faturas, overrides)).toBe(false);
  });
});

describe("Serviços: fila e catálogo", () => {
  it("a fila é de Caixa, Manobrista e Lavador; Administrador e Gerente ficam fora", () => {
    for (const perfil of [Caixa, Manobrista, Lavador]) expect(podeAcessar(perfil, AREA.ServicosFila)).toBe(true);
    for (const perfil of [Administrador, Gerente, Financeiro]) expect(podeAcessar(perfil, AREA.ServicosFila)).toBe(false);
  });

  it("o catálogo abre só para Administrador e Gerente, os mesmos que o mantêm", () => {
    for (const perfil of [Administrador, Gerente]) {
      expect(podeAcessar(perfil, AREA.ServicosCatalogoConsulta)).toBe(true);
      expect(podeAcessar(perfil, AREA.ServicosCatalogo)).toBe(true);
    }
    for (const perfil of [Caixa, Manobrista, Lavador, Financeiro]) expect(podeAcessar(perfil, AREA.ServicosCatalogoConsulta)).toBe(false);
  });

  it("o Financeiro não tem acesso a serviços: nem à fila nem ao catálogo", () => {
    for (const area of [AREA.ServicosFila, AREA.ServicosCatalogoConsulta, AREA.ServicosCatalogo, AREA.ServicosPatio, AREA.Servicos]) {
      expect(podeAcessar(Financeiro, area)).toBe(false);
    }
  });

  it("as ações dentro do ticket do Pátio seguem como estavam", () => {
    expect(podeAcessar(Administrador, AREA.Servicos)).toBe(true);
    expect(podeAcessar(Gerente, AREA.Servicos)).toBe(true);
    expect(podeAcessar(Gerente, AREA.ServicosPatio)).toBe(true);
    expect(podeAcessar(Lavador, AREA.ServicosPatio)).toBe(false);
  });
});
