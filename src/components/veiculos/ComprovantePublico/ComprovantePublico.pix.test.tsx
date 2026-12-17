import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { renderWithProviders } from "@/test/render";
import type { ComprovanteCliente, PagamentoPixPedido } from "@/types/veiculo";

vi.mock("@/lib/api/services/patio", () => ({ consultarComprovante: vi.fn(), consultarSituacaoComprovante: vi.fn(), solicitarPagamentoPix: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("./reciboPdf", () => ({ baixarReciboPdf: vi.fn() }));
vi.mock("./reciboPixPdf", () => ({ baixarReciboPixPdf: vi.fn() }));

import { consultarComprovante, consultarSituacaoComprovante, solicitarPagamentoPix } from "@/lib/api/services/patio";
import { ComprovantePublico } from "./ComprovantePublico";
import { baixarReciboPixPdf } from "./reciboPixPdf";

const comprovante: ComprovanteCliente = {
  cnpj: "66326569000150",
  razaoSocial: "Estacionamento Central",
  endereco: "Avenida Sete de Setembro, 123",
  telefone: "54996384949",
  placa: "LWJ2686",
  modelo: "Fusca",
  cor: "teste",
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

const PEDIDO: PagamentoPixPedido = {
  status: 1,
  valor: 12.5,
  cobreAte: "2026-10-17T12:26:00",
  copiaECola: "00020126580014BR.GOV.BCB.PIX0136chave-fake",
  expiraEm: "2026-10-17T11:21:21",
  idPix: null,
};

const PAGO = {
  disponivel: true,
  status: 2,
  valor: 12.5,
  cobreAte: "2026-10-17T12:26:00",
  pagoEm: "2026-10-17T11:15:00",
  idPix: "E2E123",
} as const;

function isoLocal(data: Date): string {
  const dois = (n: number) => String(n).padStart(2, "0");
  return `${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}T${dois(data.getHours())}:${dois(data.getMinutes())}:${dois(data.getSeconds())}`;
}

// O servidor responde com a hora dele (aqui, a mesma do relógio simulado) a cada consulta.
function servidorResponde(montar: (n: number) => Partial<ComprovanteCliente>) {
  let chamadas = 0;
  vi.mocked(consultarComprovante).mockImplementation(async () => ({ ...comprovante, dataHoraConsulta: isoLocal(new Date()), ...montar(chamadas++) }));
}

function renderizar(options: { advanceTimers?: boolean } = {}) {
  const user = userEvent.setup(options.advanceTimers ? { advanceTimers: vi.advanceTimersByTime } : undefined);
  return { user, ...renderWithProviders(<ComprovantePublico token="227SUSYV" />) };
}

async function abrirTelaDoPix(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole("button", { name: /Pagar .* com Pix/ }));
  await screen.findByRole("heading", { name: "Pagar com Pix" });
}

async function avancar(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

describe("ComprovantePublico: pagamento por Pix", () => {
  beforeEach(() => {
    vi.mocked(consultarComprovante).mockReset();
    vi.mocked(consultarSituacaoComprovante).mockReset();
    vi.mocked(consultarSituacaoComprovante).mockResolvedValue({ situacao: 1, tokenRecibo: null, dataHoraSaida: null });
    vi.mocked(solicitarPagamentoPix).mockReset();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date("2026-10-17T11:11:21"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("sem pagamento digital, não mostra o bloco de Pix nem chama o pagamento", async () => {
    vi.mocked(consultarComprovante).mockResolvedValue(comprovante);
    renderizar({ advanceTimers: true });
    await screen.findByRole("heading", { name: "Estacionamento Central" });
    expect(screen.queryByRole("button", { name: /com Pix/ })).not.toBeInTheDocument();
    expect(solicitarPagamentoPix).not.toHaveBeenCalled();
  });

  it("com o pagamento digital indisponível, a página fica como antes", async () => {
    vi.mocked(consultarComprovante).mockResolvedValue({ ...comprovante, pagamentoDigital: { disponivel: false } });
    renderizar({ advanceTimers: true });
    await screen.findByRole("heading", { name: "Estacionamento Central" });
    expect(screen.queryByRole("button", { name: /com Pix/ })).not.toBeInTheDocument();
    expect(solicitarPagamentoPix).not.toHaveBeenCalled();
  });

  it("com o pagamento disponível, mostra o bloco de Pix com o valor atual, sem chamar o pagamento ainda", async () => {
    vi.mocked(consultarComprovante).mockResolvedValue({ ...comprovante, pagamentoDigital: { disponivel: true } });
    renderizar({ advanceTimers: true });
    expect(await screen.findByRole("button", { name: /Pagar R\$\s*12,50 com Pix/ })).toBeEnabled();
    expect(solicitarPagamentoPix).not.toHaveBeenCalled();
  });

  it("ao tocar em pagar, gera o Pix só com o token e mostra a tela de pagamento", async () => {
    vi.mocked(consultarComprovante).mockResolvedValue({ ...comprovante, pagamentoDigital: { disponivel: true } });
    vi.mocked(solicitarPagamentoPix).mockResolvedValue(PEDIDO);
    const { user } = renderizar({ advanceTimers: true });
    await abrirTelaDoPix(user);

    expect(solicitarPagamentoPix).toHaveBeenCalledWith("227SUSYV");
    expect(screen.getByTestId("pix-copia-cola")).toHaveTextContent(PEDIDO.copiaECola);
    expect(screen.getByRole("img", { name: "QR code do Pix" })).toBeInTheDocument();
    expect(screen.getByText("Aguardando pagamento")).toBeInTheDocument();
    expect(screen.queryByLabelText("Dados da entrada")).not.toBeInTheDocument();
  });

  it("o botão fica desabilitado enquanto o Pix é gerado, sem duplo envio", async () => {
    vi.mocked(consultarComprovante).mockResolvedValue({ ...comprovante, pagamentoDigital: { disponivel: true } });
    let resolver: (pedido: PagamentoPixPedido) => void = () => {};
    vi.mocked(solicitarPagamentoPix).mockReturnValue(new Promise((resolve) => (resolver = resolve)));
    const { user } = renderizar({ advanceTimers: true });

    await user.click(await screen.findByRole("button", { name: /Pagar .* com Pix/ }));
    const gerando = await screen.findByRole("button", { name: "Gerando Pix..." });
    expect(gerando).toBeDisabled();
    await user.click(gerando);
    expect(solicitarPagamentoPix).toHaveBeenCalledTimes(1);
    act(() => resolver(PEDIDO));
    await screen.findByRole("heading", { name: "Pagar com Pix" });
  });

  it("consulta o comprovante de tempos em tempos e, ao virar pago, mostra a confirmação sozinho", async () => {
    servidorResponde((n) => ({ pagamentoDigital: n < 3 ? { disponivel: true } : { ...PAGO } }));
    vi.mocked(solicitarPagamentoPix).mockResolvedValue(PEDIDO);
    const { user } = renderizar({ advanceTimers: true });
    await abrirTelaDoPix(user);
    const antes = vi.mocked(consultarComprovante).mock.calls.length;

    await avancar(4_100);
    expect(vi.mocked(consultarComprovante).mock.calls.length).toBeGreaterThan(antes);

    await avancar(8_200);
    expect(await screen.findByText("Saia até")).toBeInTheDocument();
    expect(screen.getByText("12:26")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "QR code de saída do veículo" })).toBeInTheDocument();
    expect(screen.getByText("227SUSYV")).toBeInTheDocument();

    // Pago, a consulta automática para.
    const chamadas = vi.mocked(consultarComprovante).mock.calls.length;
    await avancar(30_000);
    expect(vi.mocked(consultarComprovante).mock.calls.length).toBe(chamadas);
  });

  it("sem Pix gerado, a página não se atualiza sozinha", async () => {
    servidorResponde(() => ({ pagamentoDigital: { disponivel: true } }));
    renderizar({ advanceTimers: true });
    await screen.findByRole("button", { name: /Pagar .* com Pix/ });
    await avancar(60_000);
    expect(consultarComprovante).toHaveBeenCalledTimes(1);
  });

  it("quando o código expira, avisa e oferece gerar um novo, com o valor do novo pedido", async () => {
    servidorResponde(() => ({ pagamentoDigital: { disponivel: true } }));
    const novo: PagamentoPixPedido = { ...PEDIDO, valor: 15, copiaECola: "NOVO-CODIGO-PIX", expiraEm: "2026-10-17T11:35:00" };
    vi.mocked(solicitarPagamentoPix).mockResolvedValueOnce(PEDIDO).mockResolvedValueOnce(novo);
    const { user } = renderizar({ advanceTimers: true });
    await abrirTelaDoPix(user);

    await avancar(10 * 60_000 + 2_000);
    expect(screen.getAllByText("Código expirado").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "Copiar código Pix" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Gerar novo código" }));
    await waitFor(() => expect(screen.getByTestId("pix-copia-cola")).toHaveTextContent("NOVO-CODIGO-PIX"));
    expect(screen.getByText(/R\$\s*15,00/)).toBeInTheDocument();
    expect(solicitarPagamentoPix).toHaveBeenCalledTimes(2);
  });

  it("falha ao gerar o Pix: mostra o erro no bloco e permite tentar de novo", async () => {
    vi.mocked(consultarComprovante).mockResolvedValue({ ...comprovante, pagamentoDigital: { disponivel: true } });
    vi.mocked(solicitarPagamentoPix).mockRejectedValueOnce(new ApiError("server", undefined, 500)).mockResolvedValueOnce(PEDIDO);
    const { user } = renderizar({ advanceTimers: true });

    await user.click(await screen.findByRole("button", { name: /Pagar .* com Pix/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível gerar o Pix");
    expect(screen.getByLabelText("Dados da entrada")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Pagar .* com Pix/ }));
    expect(await screen.findByRole("heading", { name: "Pagar com Pix" })).toBeInTheDocument();
  });

  it("Pix indisponível no momento: orienta a pagar na saída", async () => {
    vi.mocked(consultarComprovante).mockResolvedValue({ ...comprovante, pagamentoDigital: { disponivel: true } });
    vi.mocked(solicitarPagamentoPix).mockRejectedValue(new ApiError("validation", undefined, 400));
    const { user } = renderizar({ advanceTimers: true });

    await user.click(await screen.findByRole("button", { name: /Pagar .* com Pix/ }));
    expect(await screen.findByText("Pix indisponível no momento. Você pode pagar na saída.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /com Pix/ })).not.toBeInTheDocument();
  });

  it("ticket encerrado ao gerar o Pix: mostra comprovante não encontrado", async () => {
    vi.mocked(consultarComprovante).mockResolvedValueOnce({ ...comprovante, pagamentoDigital: { disponivel: true } });
    vi.mocked(consultarComprovante).mockRejectedValue(new ApiError("not_found", undefined, 404));
    vi.mocked(solicitarPagamentoPix).mockRejectedValue(new ApiError("not_found", undefined, 404));
    const { user } = renderizar({ advanceTimers: true });

    await user.click(await screen.findByRole("button", { name: /Pagar .* com Pix/ }));
    expect(await screen.findByRole("heading", { name: "Comprovante não encontrado" })).toBeInTheDocument();
  });

  it("uma falha na atualização automática não derruba a tela do Pix e avisa que tenta de novo", async () => {
    vi.mocked(consultarComprovante).mockResolvedValueOnce({ ...comprovante, pagamentoDigital: { disponivel: true } });
    vi.mocked(consultarComprovante).mockRejectedValue(new ApiError("network"));
    vi.mocked(solicitarPagamentoPix).mockResolvedValue(PEDIDO);
    const { user } = renderizar({ advanceTimers: true });
    await abrirTelaDoPix(user);

    await avancar(4_100);
    expect(await screen.findByText("Não conseguimos atualizar. Tentando de novo…")).toBeInTheDocument();
    expect(screen.getByTestId("pix-copia-cola")).toBeInTheDocument();
  });

  it("quando o servidor limita as consultas, espaça as próximas e não mostra erro técnico", async () => {
    vi.mocked(consultarComprovante).mockResolvedValueOnce({ ...comprovante, pagamentoDigital: { disponivel: true } });
    vi.mocked(consultarComprovante).mockRejectedValue(new ApiError("rate_limited", undefined, 429));
    vi.mocked(solicitarPagamentoPix).mockResolvedValue(PEDIDO);
    const { user } = renderizar({ advanceTimers: true });
    await abrirTelaDoPix(user);

    await avancar(4_100);
    const depoisDoLimite = vi.mocked(consultarComprovante).mock.calls.length;
    await avancar(10_000);
    expect(vi.mocked(consultarComprovante).mock.calls.length).toBe(depoisDoLimite);
    await avancar(6_000);
    expect(vi.mocked(consultarComprovante).mock.calls.length).toBe(depoisDoLimite + 1);
    expect(screen.queryByText(/Muitas tentativas/)).not.toBeInTheDocument();
  });

  it("reabrir um comprovante já pago abre direto no ticket pago, no prazo, sem oferecer pagar de novo", async () => {
    vi.mocked(consultarComprovante).mockResolvedValue({ ...comprovante, pagamentoDigital: { ...PAGO } });
    renderizar({ advanceTimers: true });

    expect(await screen.findByText("Pago")).toBeInTheDocument();
    expect(screen.getByText("Saia até")).toBeInTheDocument();
    expect(screen.getByText("12:26")).toBeInTheDocument();
    expect(screen.getByText("Faltam 75 min")).toBeInTheDocument();
    expect(screen.getByText(/Pix, hoje às 11:15/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /com Pix/ })).not.toBeInTheDocument();
    expect(solicitarPagamentoPix).not.toHaveBeenCalled();
  });

  it("depois do prazo, mostra só o que falta pagar e oferece pagar a diferença", async () => {
    vi.setSystemTime(new Date("2026-10-17T12:40:00"));
    vi.mocked(consultarComprovante).mockResolvedValue({
      ...comprovante,
      dataHoraConsulta: "2026-10-17T12:40:00",
      valorAtual: 17.5,
      pagamentoDigital: { ...PAGO },
    });
    vi.mocked(solicitarPagamentoPix).mockResolvedValue(PEDIDO);
    const { user } = renderizar({ advanceTimers: true });

    expect(await screen.findByText("Prazo terminou às 12:26")).toBeInTheDocument();
    const conta = screen.getByLabelText("Conta do ticket");
    expect(within(conta).getByText("Total agora").nextElementSibling).toHaveTextContent(/R\$\s*17,50/);
    expect(within(conta).getByText("Já pago no Pix").nextElementSibling).toHaveTextContent(/R\$\s*12,50/);
    expect(within(conta).getAllByText(/R\$\s*5,00/)).toHaveLength(1);

    await user.click(screen.getByRole("button", { name: /Pagar diferença de R\$\s*5,00/ }));
    expect(solicitarPagamentoPix).toHaveBeenCalledWith("227SUSYV");
  });

  it("depois de pago, o PDF é o recibo do Pix, com os dados do pagamento", async () => {
    vi.mocked(consultarComprovante).mockResolvedValue({ ...comprovante, pagamentoDigital: { ...PAGO } });
    vi.mocked(baixarReciboPixPdf).mockResolvedValue();
    const { user } = renderizar({ advanceTimers: true });

    await user.click(await screen.findByRole("button", { name: "Baixar PDF" }));
    expect(baixarReciboPixPdf).toHaveBeenCalledWith(
      expect.objectContaining({ token: "227SUSYV", placa: "LWJ2686" }),
      { valor: 12.5, cobreAte: "2026-10-17T12:26:00", pagoEm: "2026-10-17T11:15:00", idPix: "E2E123" },
    );
  });

  it("com o Pix pendente no servidor mas sem pedido na tela (página recarregada), o botão recupera o mesmo Pix", async () => {
    vi.mocked(consultarComprovante).mockResolvedValue({ ...comprovante, pagamentoDigital: { disponivel: true, status: 1 } });
    vi.mocked(solicitarPagamentoPix).mockResolvedValue(PEDIDO);
    const { user } = renderizar({ advanceTimers: true });
    await abrirTelaDoPix(user);
    expect(screen.getByTestId("pix-copia-cola")).toHaveTextContent(PEDIDO.copiaECola);
  });
});

describe("ComprovantePublico: voltar da tela do Pix", () => {
  beforeEach(() => {
    vi.mocked(consultarComprovante).mockReset();
    vi.mocked(solicitarPagamentoPix).mockReset();
  });

  it("o botão voltar da tela leva ao ticket, que continua com o bloco de Pix", async () => {
    vi.mocked(consultarComprovante).mockResolvedValue({ ...comprovante, pagamentoDigital: { disponivel: true } });
    vi.mocked(solicitarPagamentoPix).mockResolvedValue(PEDIDO);
    const { user } = renderizar();

    await user.click(await screen.findByRole("button", { name: /Pagar .* com Pix/ }));
    await screen.findByRole("heading", { name: "Pagar com Pix" });
    await user.click(screen.getByRole("button", { name: "Voltar ao ticket" }));

    expect(await screen.findByLabelText("Dados da entrada")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Pagar .* com Pix/ })).toBeInTheDocument();
  });
});
