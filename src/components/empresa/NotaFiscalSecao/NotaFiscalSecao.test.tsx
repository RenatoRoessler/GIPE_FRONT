import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Accordion } from "@/components/ui/Accordion";
import { ApiError } from "@/lib/api/errors";
import { renderWithProviders } from "@/test/render";
import type { ConfiguracaoNota } from "@/types/notaFiscal";

vi.mock("@/lib/api/services/notaFiscal", () => ({ getConfiguracaoNota: vi.fn(), salvarConfiguracaoNota: vi.fn() }));
vi.mock("@/lib/implantacao", () => ({ marcarNotaFiscalConfigurada: vi.fn() }));

import { getConfiguracaoNota, salvarConfiguracaoNota } from "@/lib/api/services/notaFiscal";
import { NotaFiscalGrupo } from "./NotaFiscalSecao";

const config: ConfiguracaoNota = {
  configurada: true,
  cnpj: "33233645000123",
  razaoSocial: "Empresa de Teste",
  padraoNfse: 1,
  modoEmissao: 2,
  ambiente: 1,
  regimeTributario: 3,
  codigoMunicipioIbge: "4204202",
  inscricaoMunicipal: null,
  codigoTributacaoNacional: "110101",
  codigoTributacaoMunicipal: null,
  codigoNbs: null,
  aliquotaIss: null,
  issRetido: false,
  discriminacaoPadrao: "Serviço de estacionamento",
  serie: "1",
  emissaoAutomatica: false,
  possuiCertificado: false,
  certificadoValidade: null,
  camposSugeridos: [],
};

function montar() {
  return renderWithProviders(
    <Accordion>
      <NotaFiscalGrupo />
    </Accordion>,
  );
}

const abrir = (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByRole("button", { name: /Nota fiscal/ }));

describe("NotaFiscalGrupo", () => {
  beforeEach(() => vi.resetAllMocks());

  it("fechado, não consulta o back", () => {
    montar();
    expect(screen.getByRole("button", { name: /Nota fiscal/ })).toHaveAttribute("aria-expanded", "false");
    expect(getConfiguracaoNota).not.toHaveBeenCalled();
  });

  it("ao abrir, carrega e mostra emitente, certificado e campos", async () => {
    const user = userEvent.setup();
    vi.mocked(getConfiguracaoNota).mockResolvedValue(config);
    montar();
    await abrir(user);

    expect(await screen.findByText("Empresa de Teste")).toBeInTheDocument();
    expect(screen.getByText("33.233.645/0001-23")).toBeInTheDocument();
    expect(screen.getByText("Não enviado")).toBeInTheDocument();
    expect(screen.getByLabelText(/Município/)).toHaveValue("4204202");
    expect(screen.getByLabelText("Código de tributação nacional")).toHaveValue("110101");
    expect(screen.getByRole("radio", { name: /Emissor Nacional/ })).toBeChecked();
    expect(screen.getByText("Emissor Nacional · Produção")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Salvar nota fiscal" })).toBeDisabled();
  });

  it("empresa sem configuração: avisa o que foi sugerido", async () => {
    const user = userEvent.setup();
    vi.mocked(getConfiguracaoNota).mockResolvedValue({ ...config, configurada: false, camposSugeridos: ["regimeTributario", "codigoMunicipioIbge"] });
    montar();
    await abrir(user);

    expect(await screen.findByText(/Preenchemos regime tributário, município a partir do CNPJ e do CEP/)).toBeInTheDocument();
    expect(screen.getByText("Não configurada")).toBeInTheDocument();
  });

  it("alterar e salvar envia o PUT completo e avisa", async () => {
    const user = userEvent.setup();
    vi.mocked(getConfiguracaoNota).mockResolvedValue(config);
    vi.mocked(salvarConfiguracaoNota).mockResolvedValue(undefined);
    montar();
    await abrir(user);

    await user.type(await screen.findByLabelText("Alíquota do ISS (%)"), "2,5");
    await user.click(screen.getByRole("button", { name: "Salvar nota fiscal" }));

    await waitFor(() => expect(salvarConfiguracaoNota).toHaveBeenCalled());
    expect(vi.mocked(salvarConfiguracaoNota).mock.calls[0][0]).toEqual({
      padraoNfse: 1,
      modoEmissao: 2,
      ambiente: 1,
      regimeTributario: 3,
      codigoMunicipioIbge: "4204202",
      codigoTributacaoNacional: "110101",
      aliquotaIss: 2.5,
      issRetido: false,
      discriminacaoPadrao: "Serviço de estacionamento",
      serie: "1",
      emissaoAutomatica: false,
    });
    expect(await screen.findByText("Configuração de nota fiscal salva.")).toBeInTheDocument();
  });

  it("código fora do formato é recusado no campo e nada é enviado", async () => {
    const user = userEvent.setup();
    vi.mocked(getConfiguracaoNota).mockResolvedValue(config);
    montar();
    await abrir(user);

    const nbs = await screen.findByLabelText("Código NBS");
    await user.type(nbs, "123");
    await user.click(screen.getByRole("button", { name: "Salvar nota fiscal" }));

    expect(await screen.findByText("O código NBS tem 9 dígitos.")).toBeInTheDocument();
    expect(salvarConfiguracaoNota).not.toHaveBeenCalled();
  });

  it("descartar volta ao que estava salvo", async () => {
    const user = userEvent.setup();
    vi.mocked(getConfiguracaoNota).mockResolvedValue(config);
    montar();
    await abrir(user);

    const inscricao = await screen.findByLabelText("Inscrição municipal");
    await user.type(inscricao, "123");
    await user.click(screen.getByRole("button", { name: "Descartar alterações" }));
    expect(screen.getByLabelText("Inscrição municipal")).toHaveValue("");
  });

  it("erro do back no salvar aparece e os dados ficam", async () => {
    const user = userEvent.setup();
    vi.mocked(getConfiguracaoNota).mockResolvedValue(config);
    vi.mocked(salvarConfiguracaoNota).mockRejectedValue(new ApiError("server", "Município inválido.", 400));
    montar();
    await abrir(user);

    await user.type(await screen.findByLabelText("Inscrição municipal"), "123");
    await user.click(screen.getByRole("button", { name: "Salvar nota fiscal" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Município inválido.");
    expect(screen.getByLabelText("Inscrição municipal")).toHaveValue("123");
  });

  it("403 mostra o aviso de permissão", async () => {
    const user = userEvent.setup();
    vi.mocked(getConfiguracaoNota).mockRejectedValue(new ApiError("forbidden", undefined, 403));
    montar();
    await abrir(user);
    expect(await screen.findByText("Você não tem permissão para acessar esta página.")).toBeInTheDocument();
  });

  it("erro de carregamento deixa tentar de novo", async () => {
    const user = userEvent.setup();
    vi.mocked(getConfiguracaoNota).mockRejectedValueOnce(new ApiError("server", "Falhou.", 500)).mockResolvedValue(config);
    montar();
    await abrir(user);

    await screen.findByRole("alert");
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findByText("Empresa de Teste")).toBeInTheDocument();
  });
});
