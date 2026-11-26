import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { formatDateTime } from "@/components/caixa/format";
import { formatMinutos } from "@/components/precos/format";
import { renderWithTheme } from "@/test/render";
import { CATEGORIA_VEICULO } from "@/types/veiculo";
import type { SaidaConsulta } from "@/types/saida";
import { ResumoSaida } from "./ResumoSaida";

const consulta: SaidaConsulta = {
  patioId: 1,
  placa: "BRA2E19",
  categoria: CATEGORIA_VEICULO.CarroMedio,
  modelo: "ONIX",
  cor: "PRATA",
  codigoTicket: 482,
  sequencial: 12,
  mensalista: false,
  dataHoraEntrada: "2026-10-17T10:00:00",
  dataHoraSaida: "2026-10-17T12:35:00",
  minutosPermanencia: 155,
  rotatividadeId: 1,
  rotatividadeDescricao: "Rotativo",
  regra: 1,
  faixaMinutosLimite: null,
  horasAdicionais: null,
  valor: 20,
};

describe("ResumoSaida", () => {
  it("sem veículo mostra traços e nenhum valor", () => {
    renderWithTheme(<ResumoSaida consulta={null} />);
    expect(screen.getByText("Valor a cobrar")).toBeInTheDocument();
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(4);
    expect(screen.queryByText(/R\$/)).not.toBeInTheDocument();
  });

  it("mostra veículo, categoria, entrada, permanência e valor", () => {
    renderWithTheme(<ResumoSaida consulta={consulta} />);
    expect(screen.getByText("BRA2E19")).toBeInTheDocument();
    expect(screen.getByText("ONIX · PRATA")).toBeInTheDocument();
    expect(screen.getByText("Carro médio")).toBeInTheDocument();
    expect(screen.getByText(formatDateTime(consulta.dataHoraEntrada))).toBeInTheDocument();
    expect(screen.getByText(formatMinutos(consulta.minutosPermanencia))).toBeInTheDocument();
    expect(screen.getByText(/R\$\s20,00/)).toBeInTheDocument();
  });

  it("mantém entrada e permanência como pares termo/descrição da mesma lista", () => {
    const { container } = renderWithTheme(<ResumoSaida consulta={consulta} />);
    const lista = container.querySelector("dl");
    expect(lista).not.toBeNull();
    expect(Array.from(lista!.querySelectorAll("dt")).map((dt) => dt.textContent)).toEqual(["Entrada", "Permanência"]);
    expect(Array.from(lista!.querySelectorAll("dd")).map((dd) => dd.textContent)).toEqual([
      formatDateTime(consulta.dataHoraEntrada),
      formatMinutos(consulta.minutosPermanencia),
    ]);
  });

  it("omite modelo e cor ausentes sem escrever null", () => {
    renderWithTheme(<ResumoSaida consulta={{ ...consulta, modelo: null, cor: "AZUL" }} />);
    expect(screen.getByText("AZUL")).toBeInTheDocument();
    expect(screen.queryByText(/null/)).not.toBeInTheDocument();
  });

  it("identifica mensalista com o card, o nome e nada a cobrar, mesmo com valor calculado", () => {
    renderWithTheme(<ResumoSaida consulta={{ ...consulta, mensalista: true, mensalistaNome: "Maria" }} />);
    expect(screen.getByText("Mensalista")).toBeInTheDocument();
    expect(screen.getByText("Maria")).toBeInTheDocument();
    expect(screen.getByText("Saída sem cobrança.")).toBeInTheDocument();
    expect(screen.getByText("Nada a cobrar")).toBeInTheDocument();
    expect(screen.queryByText(/R\$\s20,00/)).not.toBeInTheDocument();
  });

  it("avulso não mostra o card de mensalista", () => {
    renderWithTheme(<ResumoSaida consulta={consulta} />);
    expect(screen.queryByText("Mensalista")).not.toBeInTheDocument();
    expect(screen.queryByText("Saída sem cobrança.")).not.toBeInTheDocument();
  });

  it("mostra 'Nada a cobrar' quando o valor é zero", () => {
    renderWithTheme(<ResumoSaida consulta={{ ...consulta, valor: 0 }} />);
    expect(screen.getByText("Nada a cobrar")).toBeInTheDocument();
  });

  it("enquanto busca mostra o carregamento anunciado e esconde os dados", () => {
    renderWithTheme(<ResumoSaida consulta={consulta} carregando />);
    expect(screen.getByRole("status", { name: "Buscando veículo" })).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByText("ONIX · PRATA")).not.toBeInTheDocument();
  });

  it("quando o valor mudou, avisa e mostra o valor antigo riscado", () => {
    renderWithTheme(<ResumoSaida consulta={{ ...consulta, valor: 25 }} valorAnterior={20} />);
    const alerta = screen.getByRole("alert");
    expect(alerta).toHaveTextContent(/mudou de R\$\s20,00 para R\$\s25,00/);
    expect(alerta).toHaveTextContent("confirme novamente");
    expect(screen.getByText(/era R\$\s20,00, agora/)).toBeInTheDocument();
  });

  it("sem mudança de valor não mostra o aviso", () => {
    renderWithTheme(<ResumoSaida consulta={consulta} valorAnterior={null} />);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("ResumoSaida: pagamento antecipado", () => {
  const comPix: SaidaConsulta = {
    ...consulta,
    valor: 5,
    valorCalculado: 10,
    valorPermanencia: 10,
    valorServicos: 0,
    valorAntecipado: 5,
    formaPagamentoAntecipado: 2,
    dataHoraAntecipado: "2026-10-17T11:22:04.671161",
  };

  it("mostra o bloco do que já foi pago, a conta e o valor a cobrar agora", () => {
    renderWithTheme(<ResumoSaida consulta={comPix} />);

    const bloco = screen.getByRole("group", { name: "Pagamento antecipado" });
    expect(bloco).toHaveTextContent("Pago antecipadamente");
    expect(bloco).toHaveTextContent(/R\$\s*5,00 · Pix/);

    const conta = screen.getByLabelText("Como o valor foi calculado");
    expect(within(conta).getByText("Permanência").nextElementSibling).toHaveTextContent(/R\$\s*10,00/);
    expect(within(conta).getByText("Pago antecipado").nextElementSibling).toHaveTextContent(/R\$\s*5,00/);

    expect(screen.getByText("Valor a cobrar agora")).toBeInTheDocument();
    expect(screen.queryByText("Valor a cobrar")).not.toBeInTheDocument();
  });

  it("o bloco vem antes do painel de valor, e o valor a cobrar é o último item", () => {
    renderWithTheme(<ResumoSaida consulta={comPix} />);
    const bloco = screen.getByRole("group", { name: "Pagamento antecipado" });
    const rotulo = screen.getByText("Valor a cobrar agora");
    expect(bloco.compareDocumentPosition(rotulo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(rotulo.parentElement).toHaveTextContent(/R\$\s*5,00$/);
  });

  it("totalmente pago: diz que não há nada a cobrar", () => {
    renderWithTheme(<ResumoSaida consulta={{ ...comPix, valor: 0, valorAntecipado: 10 }} />);
    expect(screen.getByRole("group", { name: "Pagamento antecipado" })).toHaveTextContent(/R\$\s*10,00/);
    expect(screen.getByText("Nada a cobrar")).toBeInTheDocument();
  });

  it("com serviços, a conta separa permanência e serviços", () => {
    renderWithTheme(<ResumoSaida consulta={{ ...comPix, valor: 25, valorCalculado: 30, valorPermanencia: 10, valorServicos: 20 }} />);
    const conta = screen.getByLabelText("Como o valor foi calculado");
    expect(within(conta).getByText("Permanência")).toBeInTheDocument();
    expect(within(conta).getByText("Serviços")).toBeInTheDocument();
  });

  it("se a conta não fecha com o valor a cobrar, mostra só o bloco e o valor que o sistema mandou", () => {
    renderWithTheme(<ResumoSaida consulta={{ ...comPix, valor: 4 }} />);
    expect(screen.getByRole("group", { name: "Pagamento antecipado" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Como o valor foi calculado")).not.toBeInTheDocument();
    expect(screen.getByText(/R\$\s*4,00/)).toBeInTheDocument();
  });

  it("sem data nem forma, o bloco continua legível, sem null", () => {
    const { container } = renderWithTheme(<ResumoSaida consulta={{ ...comPix, dataHoraAntecipado: null, formaPagamentoAntecipado: null }} />);
    expect(screen.getByRole("group", { name: "Pagamento antecipado" })).toHaveTextContent(/Outra forma/);
    expect(container).not.toHaveTextContent("null");
    expect(container).not.toHaveTextContent("undefined");
  });

  it("com valor alterado, mantém o aviso e o valor antigo riscado", () => {
    renderWithTheme(<ResumoSaida consulta={comPix} valorAnterior={3} />);
    expect(screen.getByRole("alert")).toHaveTextContent(/O valor mudou de R\$\s*3,00 para R\$\s*5,00/);
    expect(screen.getByRole("group", { name: "Pagamento antecipado" })).toBeInTheDocument();
  });

  it.each([
    ["zero", { valorAntecipado: 0 }],
    ["nulo", { valorAntecipado: null }],
    ["ausente", {}],
  ])("sem pagamento antecipado (%s) a tela é a de sempre", (_nome, alteracao) => {
    renderWithTheme(<ResumoSaida consulta={{ ...consulta, ...alteracao }} />);
    expect(screen.queryByRole("group", { name: "Pagamento antecipado" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Como o valor foi calculado")).not.toBeInTheDocument();
    expect(screen.getByText("Valor a cobrar")).toBeInTheDocument();
  });

  it("de mensalista não mostra o bloco", () => {
    renderWithTheme(<ResumoSaida consulta={{ ...comPix, mensalista: true }} />);
    expect(screen.queryByRole("group", { name: "Pagamento antecipado" })).not.toBeInTheDocument();
  });
});
