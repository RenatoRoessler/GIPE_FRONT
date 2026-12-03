import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import * as area from "@/lib/api/services/areaMensalista";
import * as acesso from "@/lib/api/services/areaMensalistaAcesso";
import { fromContratos, fromPatio } from "@/lib/api/services/areaMensalista.mapper";
import { renderWithProviders } from "@/test/render";
import { FormularioLoginMensalista, SenhaPeloLinkTela } from "./acesso";
import { ComprovanteTela, ContratosTela } from "./contratos";
import { InicioTela } from "./InicioTela";
import { NavCliente } from "./NavCliente";
import { PixTela } from "./pagamentos";

const router = { replace: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router, usePathname: () => "/mensalista" }));
vi.mock("@/lib/api/services/areaMensalista");
vi.mock("@/lib/api/services/areaMensalistaAcesso");

describe("área do mensalista", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(acesso.consultarConta).mockResolvedValue({ nome: "Carlos Souza", tipoPessoa: 1, documentoMascarado: "", emailMascarado: "" });
    vi.mocked(area.consultarContrato).mockRejectedValue(new ApiError("server"));
  });

  it("login valida o documento antes de chamar a API e entra", async () => {
    vi.mocked(acesso.entrar).mockResolvedValue({ accessToken: "a", refreshToken: null, autenticado: true });
    const user = userEvent.setup();
    renderWithProviders(<FormularioLoginMensalista />);

    await user.click(screen.getByRole("button", { name: "Entrar" }));
    expect(screen.getByText("Informe um CPF válido.")).toBeInTheDocument();
    expect(acesso.entrar).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText("CPF"), "52998224725");
    await user.type(screen.getByLabelText("Senha"), "segredo123");
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/mensalista"));
    expect(acesso.entrar).toHaveBeenCalledWith("529.982.247-25", "segredo123", true);
  });

  it("link de senha vencido tem saída para pedir outro", async () => {
    vi.mocked(acesso.consultarAcesso).mockRejectedValue(new ApiError("validation"));
    renderWithProviders(<SenhaPeloLinkTela token="abc" />);

    expect(await screen.findByRole("link", { name: "Pedir novo link" })).toBeInTheDocument();
  });

  it("Início sem carro no pátio explica e leva à Utilização", async () => {
    vi.mocked(area.consultarPatio).mockResolvedValue(fromPatio({}));
    renderWithProviders(<InicioTela />);

    expect(await screen.findByText("Nenhum carro seu no pátio agora")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver entradas e saídas" })).toHaveAttribute("href", "/mensalista/utilizacao");
  });

  it("o selo de Pagamentos conta só as cobranças para pagar agora", async () => {
    vi.mocked(area.consultarPatio).mockResolvedValue(fromPatio({ cobrancasParaPagar: [{ mensalistaId: 1 }] }));
    renderWithProviders(<NavCliente />);

    expect(await screen.findByLabelText("1 para pagar")).toBeInTheDocument();
  });

  it("sem cobrança para pagar agora não há selo", async () => {
    vi.mocked(area.consultarPatio).mockResolvedValue(fromPatio({}));
    renderWithProviders(<NavCliente />);

    await waitFor(() => expect(area.consultarPatio).toHaveBeenCalled());
    expect(screen.queryByLabelText(/para pagar/)).not.toBeInTheDocument();
  });

  it("só mostra o botão de pagar quando o back libera", async () => {
    vi.mocked(area.consultarPatio).mockResolvedValue(fromPatio({}));
    vi.mocked(area.listarContratos).mockResolvedValue(
      fromContratos([
        { mensalistaId: 1, estacionamento: "Centro", tipoMensal: "Diurno", pagamentoDigitalDisponivel: true },
        { mensalistaId: 2, estacionamento: "Norte", tipoMensal: "Integral" },
      ]),
    );
    renderWithProviders(<ContratosTela />);

    expect(await screen.findByRole("region", { name: "Norte" })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Pagar com PIX" })).toHaveLength(1);
  });

  it("comprovante informa quando a saída já foi registrada", async () => {
    vi.mocked(area.consultarPatioDoContrato).mockResolvedValue(fromPatio({}));
    renderWithProviders(<ComprovanteTela id={1} placa="BRA2E19" />);

    expect(await screen.findByText("A saída deste veículo já foi registrada.")).toBeInTheDocument();
  });

  it.each([
    [{ status: 1, pago: false, expirado: false }, "Aguardando pagamento"],
    [{ status: 2, pago: true, expirado: false }, "Mensalidade paga"],
    [{ status: 1, pago: false, expirado: true }, "PIX expirado"],
    [{ status: 3, pago: false, expirado: false }, "PIX cancelado"],
    [{ status: 4, pago: false, expirado: false }, "Pagamento em duplicidade"],
  ])("PIX com situação %o mostra %s", async (situacao, texto) => {
    vi.mocked(area.gerarPix).mockResolvedValue({ id: "9", valor: 180, copiaCola: "000201", expiracao: null });
    vi.mocked(area.consultarPix).mockResolvedValue({ ...situacao, copiaCola: null, expiracao: null });
    renderWithProviders(<PixTela id={1} />);

    expect(await screen.findByText(texto)).toBeInTheDocument();
  });
});
