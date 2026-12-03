import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { renderWithProviders } from "@/test/render";
import { CONTRATO_STATUS, SITUACAO_AGUARDANDO_PRIMEIRO_PAGAMENTO, TIPO_PESSOA, type Mensalista } from "@/types/mensalista";

vi.mock("@/lib/api/services/mensalista", () => ({
  getContratoMensalista: vi.fn(),
  reenviarContrato: vi.fn(),
  enviarAcessoApp: vi.fn(),
}));

import { enviarAcessoApp, getContratoMensalista } from "@/lib/api/services/mensalista";
import { MensalistaFichaModal } from "./MensalistaFichaModal";

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute("open");
  };
});

const maria: Mensalista = {
  mensalistaId: 1,
  mensalistaTipoId: 3,
  tipoMensal: "Diurno",
  categoria: 99,
  valorMensalidade: 280,
  tipoPessoa: TIPO_PESSOA.Fisica,
  documento: "52998224725",
  nome: "Maria Souza",
  email: "maria@exemplo.com",
  celular: "11912345678",
  diaVencimento: 5,
  ativo: true,
  veiculos: [],
  situacao: "Em Dia",
  dataProximoVencimento: null,
  diasAteProximoVencimento: null,
};

const handlers = { onClose: vi.fn(), onEditar: vi.fn(), onReceberPagamento: vi.fn(), onToast: vi.fn() };
const NOME = "Enviar acesso ao app";

beforeEach(() => vi.resetAllMocks());

describe("MensalistaFichaModal: acesso ao app", () => {
  it("envia e mostra o e-mail mascarado", async () => {
    vi.mocked(enviarAcessoApp).mockResolvedValue({ email: "m****@exemplo.com", possuiConta: false });
    const user = userEvent.setup();
    renderWithProviders(<MensalistaFichaModal mensalista={maria} {...handlers} />);

    await user.click(screen.getByRole("button", { name: NOME }));

    await waitFor(() => expect(handlers.onToast).toHaveBeenCalledWith(expect.stringContaining("m****@exemplo.com")));
    expect(enviarAcessoApp).toHaveBeenCalledWith(1);
  });

  it("mostra o erro do back", async () => {
    vi.mocked(enviarAcessoApp).mockRejectedValue(new ApiError("validation", "Contrato não aceito.", 400));
    const user = userEvent.setup();
    renderWithProviders(<MensalistaFichaModal mensalista={maria} {...handlers} />);

    await user.click(screen.getByRole("button", { name: NOME }));

    await waitFor(() => expect(handlers.onToast).toHaveBeenCalledWith("Contrato não aceito.", "error"));
  });

  it("não oferece enquanto o contrato não foi aceito", async () => {
    vi.mocked(getContratoMensalista).mockResolvedValue({
      status: CONTRATO_STATUS.Pendente,
      versao: "1",
      titulo: "Contrato",
      dataGeracao: null,
      tokenExpiracao: new Date(Date.now() + 86_400_000).toISOString(),
      dataAceite: null,
    });
    renderWithProviders(
      <MensalistaFichaModal mensalista={{ ...maria, ativo: false, situacao: SITUACAO_AGUARDANDO_PRIMEIRO_PAGAMENTO }} {...handlers} />,
    );

    expect(await screen.findByRole("button", { name: "Reenviar contrato" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: NOME })).not.toBeInTheDocument();
  });
});
