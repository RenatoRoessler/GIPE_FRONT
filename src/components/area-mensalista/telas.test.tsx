import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { EVENTO_SESSAO_ENCERRADA } from "@/lib/api/clientMensalista";
import * as area from "@/lib/api/services/areaMensalista";
import * as acesso from "@/lib/api/services/areaMensalistaAcesso";
import {
  fromCobrancas,
  fromContratos,
  fromDetalhe,
  fromPatio,
  fromTexto,
  fromUtilizacao,
} from "@/lib/api/services/areaMensalista.mapper";
import { salvarSessao } from "@/lib/mensalistaSessao";
import { renderWithProviders } from "@/test/render";
import { EsqueciTela, FormularioLoginMensalista, SenhaPeloLinkTela } from "./acesso";
import { AreaAutenticada } from "./AreaAutenticada";
import { ContaTela, TrocarSenhaTela } from "./conta";
import { ContratosTela, DetalheTela, TextoTela } from "./contratos";
import { InicioTela } from "./InicioTela";
import { NavCliente } from "./NavCliente";
import { PagamentosTela, PixTela } from "./pagamentos";
import { INTERVALO_PATIO_MS } from "./queries";
import { UtilizacaoTela } from "./UtilizacaoTela";

const router = { replace: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router, usePathname: () => "/mensalista/contratos/1" }));
vi.mock("@/lib/api/services/areaMensalista");
vi.mock("@/lib/api/services/areaMensalistaAcesso");

const conta = { nome: "Carlos Souza", tipoPessoa: 1, documentoMascarado: "***.456.789-**", emailMascarado: "c*****@gmail.com" };
const comprovante = { placa: "BRA2E19", token: "K7Q29XMB", dataHoraEntrada: "2026-12-02T08:12:00", sequencial: 152 };

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute("open");
  };
});

beforeEach(() => {
  vi.resetAllMocks();
  sessionStorage.clear();
  localStorage.clear();
  vi.mocked(acesso.consultarConta).mockResolvedValue(conta);
  vi.mocked(area.consultarPatio).mockResolvedValue(fromPatio({}));
  vi.mocked(area.consultarPatioDoContrato).mockResolvedValue(fromPatio({}));
  vi.mocked(area.listarContratos).mockResolvedValue([]);
});

afterEach(() => vi.useRealTimers());

describe("guarda e navegação", () => {
  it("sem sessão leva ao login do mensalista e não mostra a tela", async () => {
    renderWithProviders(<AreaAutenticada>segredo</AreaAutenticada>);

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/mensalista/login"));
    expect(screen.queryByText("segredo")).not.toBeInTheDocument();
  });

  it("com sessão mostra a tela; sessão encerrada volta ao login", () => {
    salvarSessao("a", null);
    renderWithProviders(<AreaAutenticada>segredo</AreaAutenticada>);
    expect(screen.getByText("segredo")).toBeInTheDocument();
    expect(router.replace).not.toHaveBeenCalled();

    act(() => void window.dispatchEvent(new Event(EVENTO_SESSAO_ENCERRADA)));
    expect(router.replace).toHaveBeenCalledWith("/mensalista/login");
  });

  it("tem 5 abas e marca a atual", () => {
    renderWithProviders(<NavCliente />);

    const abas = within(screen.getByRole("navigation", { name: "Menu principal" })).getAllByRole("link");
    expect(abas).toHaveLength(5);
    expect(screen.getByRole("link", { name: "Contratos" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Início" })).not.toHaveAttribute("aria-current");
  });
});

describe("acesso", () => {
  it("pessoa jurídica, sem manter conectado, e a mensagem de bloqueio do back", async () => {
    vi.mocked(acesso.entrar).mockRejectedValue(new ApiError("validation", "Conta bloqueada por 15 minutos.", 400));
    const user = userEvent.setup();
    renderWithProviders(<FormularioLoginMensalista />);

    await user.click(screen.getByRole("radio", { name: "Pessoa jurídica" }));
    await user.type(screen.getByLabelText("CNPJ"), "12ABC34501DE35");
    await user.type(screen.getByLabelText("Senha"), "segredo123");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Conta bloqueada por 15 minutos.");
    expect(acesso.entrar).toHaveBeenCalledWith("12.ABC.345/01DE-35", "segredo123", false);
  });

  it("401 no login vira a mensagem genérica", async () => {
    vi.mocked(acesso.entrar).mockRejectedValue(new ApiError("unauthorized", undefined, 401));
    const user = userEvent.setup();
    renderWithProviders(<FormularioLoginMensalista />);

    await user.type(screen.getByLabelText("CPF"), "52998224725");
    await user.type(screen.getByLabelText("Senha"), "errada123");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Documento ou senha inválidos.");
  });

  it("esqueci a senha confirma sem dizer se a conta existe", async () => {
    vi.mocked(acesso.esqueciSenha).mockResolvedValue();
    const user = userEvent.setup();
    renderWithProviders(<EsqueciTela />);

    await user.type(screen.getByLabelText("CPF"), "52998224725");
    await user.click(screen.getByRole("button", { name: "Enviar link" }));

    expect(await screen.findByText(/Se houver uma conta com esse documento/)).toBeInTheDocument();
  });

  async function preencherSenha(user: ReturnType<typeof userEvent.setup>, botao: string) {
    await user.type(await screen.findByLabelText("Nova senha"), "segredo123");
    await user.type(screen.getByLabelText("Repita a senha"), "segredo123");
    await user.click(screen.getByRole("button", { name: botao }));
  }

  it.each([
    [true, () => expect(router.replace).toHaveBeenCalledWith("/mensalista")],
    [false, () => expect(screen.getByText(/Ainda não há contrato aceito/)).toBeInTheDocument()],
  ])("criar senha com autenticado=%s", async (autenticado, verificar) => {
    vi.mocked(acesso.consultarAcesso).mockResolvedValue({ ...conta, possuiSenha: false, expiracao: null });
    vi.mocked(acesso.criarSenha).mockResolvedValue({ accessToken: null, refreshToken: null, autenticado });
    const user = userEvent.setup();
    renderWithProviders(<SenhaPeloLinkTela token="t" />);

    await preencherSenha(user, "Criar senha e entrar");

    await waitFor(verificar);
  });

  it("link de quem já tem senha redefine e leva ao login", async () => {
    vi.mocked(acesso.consultarAcesso).mockResolvedValue({ ...conta, possuiSenha: true, expiracao: null });
    vi.mocked(acesso.redefinirSenha).mockResolvedValue();
    const user = userEvent.setup();
    renderWithProviders(<SenhaPeloLinkTela token="t" />);

    await preencherSenha(user, "Redefinir senha");

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/mensalista/login?senha=redefinida"));
    expect(acesso.criarSenha).not.toHaveBeenCalled();
  });
});

describe("telas do mensalista", () => {
  it("Início: tickets com QR, avulso com próxima faixa e aviso de cobranças", async () => {
    vi.mocked(area.consultarPatio).mockResolvedValue(
      fromPatio({
        veiculos: [
          { mensalistaId: 1, comprovante },
          { mensalistaId: 2, avulso: true, comprovante: { ...comprovante, placa: "RIO4F21", valorAtual: 18, proximaFaixa: { dataHora: "2026-12-02T12:05:00", valor: 24 } } },
        ],
        cobrancasParaPagar: [{ tipoMensal: "Diurno", situacaoTexto: "Vence hoje" }],
      }),
    );
    renderWithProviders(<InicioTela />);

    expect(await screen.findByText("Seus 2 carros estão no pátio")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "QR Code da saída do BRA2E19" })).toBeInTheDocument();
    expect(screen.getByText("Próxima faixa às 12:05")).toBeInTheDocument();
    expect(screen.getByText("1 mensalidade para pagar")).toBeInTheDocument();
  });

  it("Início: consulta o pátio de novo a cada 30 segundos", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderWithProviders(<InicioTela />);
    await waitFor(() => expect(area.consultarPatio).toHaveBeenCalledTimes(1));

    await act(() => vi.advanceTimersByTimeAsync(INTERVALO_PATIO_MS));

    expect(area.consultarPatio).toHaveBeenCalledTimes(2);
  });

  it("Contratos: agrupa por estacionamento e mostra a situação do back", async () => {
    vi.mocked(area.listarContratos).mockResolvedValue(
      fromContratos([
        { mensalistaId: 1, estacionamento: "Centro", situacaoTexto: "Em dia" },
        { mensalistaId: 2, estacionamento: "Norte", situacaoTexto: "Inativo" },
      ]),
    );
    renderWithProviders(<ContratosTela />);

    expect(within(await screen.findByRole("region", { name: "Centro" })).getByText("Em dia")).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Norte" })).getByText("Inativo")).toBeInTheDocument();
  });

  it("Detalhe: mostra o carro no pátio, a data em que o pagamento abre e o link do texto", async () => {
    vi.mocked(area.consultarContrato).mockResolvedValue(
      fromDetalhe({ mensalistaId: 1, tipoMensal: "Diurno", proximoVencimento: "2026-12-18", pagamentoAbreEm: "2026-12-13", contratante: { nome: "Carlos" } }),
    );
    vi.mocked(area.consultarPatioDoContrato).mockResolvedValue(fromPatio({ veiculos: [{ mensalistaId: 1, comprovante }] }));
    renderWithProviders(<DetalheTela id={1} />);

    expect(await screen.findByRole("link", { name: /Ver comprovante/ })).toHaveAttribute("href", "/mensalista/contratos/1/comprovante/BRA2E19");
    expect(screen.getByText("O pagamento pelo app abre em 13/12.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ver contrato aceito/ })).toHaveAttribute("href", "/mensalista/contratos/1/texto");
  });

  it("Contrato aceito: preserva as quebras de linha", async () => {
    vi.mocked(area.consultarTextoContrato).mockResolvedValue(fromTexto({ titulo: "Contrato", versao: 3, conteudo: "linha 1\nlinha 2", hash: "9f2c" }));
    renderWithProviders(<TextoTela id={1} />);

    expect((await screen.findByText(/linha 1/)).textContent).toBe("linha 1\nlinha 2");
    expect(screen.getByText("SHA-256 9f2c")).toBeInTheDocument();
  });

  it("Utilização: troca o período, mostra totais, dias, no pátio, avulso e lista limitada", async () => {
    vi.mocked(area.consultarUtilizacao).mockResolvedValue(
      fromUtilizacao({
        totalEntradas: 2,
        tempoNoPatio: "10h",
        limitado: true,
        noPatio: [{ placa: "BRA2E19", dataHoraEntrada: "2026-12-02T08:12:00" }],
        dias: [{ data: "2026-12-01", passagens: [{ placa: "RIO4F21", dataHoraEntrada: "2026-12-01T10:00:00", dataHoraSaida: "2026-12-01T12:00:00", avulso: true, valorPago: 18 }] }],
      }),
    );
    const user = userEvent.setup();
    renderWithProviders(<UtilizacaoTela />);

    expect(await screen.findByText("10h")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "No pátio" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Ter · 01/12" })).toHaveTextContent("avulso");
    expect(screen.getByText(/as mais antigas ficaram de fora/)).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: "3 meses" }));
    await waitFor(() => expect(area.consultarUtilizacao).toHaveBeenLastCalledWith("3m"));
  });

  it("Pagamentos: em aberto com data de abertura e histórico", async () => {
    vi.mocked(area.consultarCobrancas).mockResolvedValue(
      fromCobrancas({
        emAberto: [{ mensalistaId: 1, tipoMensal: "Diurno", valor: 220, pagamentoAbreEm: "2026-12-13" }],
        historico: [{ tipoMensal: "Noturno", dataVencimento: "2026-11-05", statusDescricao: "Paga", valor: 180 }],
      }),
    );
    renderWithProviders(<PagamentosTela />);

    expect(await screen.findByText("O pagamento pelo app abre em 13/12.")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Pagar com PIX" })).not.toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "Histórico" })).getByText("Paga")).toBeInTheDocument();
  });

  it("PIX: copia o código e consulta a situação a cada 4 segundos até pagar", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.mocked(area.consultarContrato).mockRejectedValue(new ApiError("server"));
    vi.mocked(area.gerarPix).mockResolvedValue({ id: "9", valor: 180, copiaCola: "000201", expiracao: "2026-12-02T12:15:00" });
    vi.mocked(area.consultarPix)
      .mockResolvedValueOnce({ status: 1, pago: false, expirado: false, copiaCola: null, expiracao: null })
      .mockResolvedValue({ status: 2, pago: true, expirado: false, copiaCola: null, expiracao: null });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderWithProviders(<PixTela id={1} />);

    await user.click(await screen.findByRole("button", { name: "Copiar código PIX" }));
    expect(await screen.findByRole("button", { name: "Código copiado" })).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe("000201");

    await act(() => vi.advanceTimersByTimeAsync(4_000));
    expect(await screen.findByText("Mensalidade paga")).toBeInTheDocument();

    const consultas = vi.mocked(area.consultarPix).mock.calls.length;
    await act(() => vi.advanceTimersByTimeAsync(12_000));
    expect(area.consultarPix).toHaveBeenCalledTimes(consultas);
  });

  it("Conta: dados mascarados e sair só depois de confirmar", async () => {
    vi.mocked(acesso.sair).mockResolvedValue();
    const user = userEvent.setup();
    const { queryClient } = renderWithProviders(<ContaTela />);
    const limpar = vi.spyOn(queryClient, "clear");

    expect(await screen.findByText("***.456.789-**")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Sair" }));
    expect(acesso.sair).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Sim, sair" }));

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/mensalista/login"));
    expect(acesso.sair).toHaveBeenCalled();
    expect(limpar).toHaveBeenCalled();
  });

  it("Trocar senha: avisa com Toast e limpa os campos", async () => {
    vi.mocked(acesso.trocarSenha).mockResolvedValue();
    const user = userEvent.setup();
    renderWithProviders(<TrocarSenhaTela />);

    await user.type(screen.getByLabelText("Senha atual"), "velha123");
    await user.type(screen.getByLabelText("Nova senha"), "nova12345");
    await user.type(screen.getByLabelText("Repita a nova senha"), "nova12345");
    await user.click(screen.getByRole("button", { name: "Trocar senha" }));

    expect(await screen.findByText(/Senha trocada/)).toBeInTheDocument();
    expect(acesso.trocarSenha).toHaveBeenCalledWith("velha123", "nova12345");
    expect(screen.getByLabelText("Senha atual")).toHaveValue("");
  });
});
