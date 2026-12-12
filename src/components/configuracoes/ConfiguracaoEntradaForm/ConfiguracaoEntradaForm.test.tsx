import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { renderWithProviders } from "@/test/render";
import type { Configuracao } from "@/types/configuracao";

const servico = vi.hoisted(() => ({ getConfiguracao: vi.fn(), updateConfiguracao: vi.fn() }));
vi.mock("@/lib/api/services/configuracao", () => servico);

import { ConfiguracaoEntradaForm } from "./ConfiguracaoEntradaForm";

const PADRAO: Configuracao = { modelo: true, cor: true, prisma: false, servicos: false, recebimentoDigital: false, gorjetaDigital: false, entradaDiretoCamera: true, alteradoPorId: null, alteradoEm: null };

function renderizar(initial: Configuracao = PADRAO, podeEditar = true) {
  return renderWithProviders(<ConfiguracaoEntradaForm initial={initial} podeEditar={podeEditar} />);
}

const chave = (nome: string) => screen.getByRole("switch", { name: nome });

beforeEach(() => {
  vi.clearAllMocks();
});

describe("ConfiguracaoEntradaForm", () => {
  it("mostra o padrão da empresa sem configuração gravada, sem auditoria e com Salvar desabilitado", () => {
    renderizar();
    expect(chave("Modelo obrigatório")).toHaveAttribute("aria-checked", "true");
    expect(chave("Cor obrigatória")).toHaveAttribute("aria-checked", "true");
    expect(chave("Prisma obrigatório")).toHaveAttribute("aria-checked", "false");
    expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
    expect(screen.queryByText(/Última alteração/)).not.toBeInTheDocument();
  });

  it("liga a frase do efeito a cada chave", () => {
    renderizar();
    expect(chave("Prisma obrigatório")).toHaveAccessibleDescription("Pede o número do prisma (de 1 a 999). Mensalista pode entrar sem ele.");
  });

  it("mostra a data da última alteração quando existe", () => {
    renderizar({ ...PADRAO, alteradoPorId: 48, alteradoEm: "2026-11-08T16:36:03" });
    expect(screen.getByText(/^Última alteração em 08\/11\/2026.*16:36\.$/)).toBeInTheDocument();
  });

  it("alterar uma chave habilita Salvar e avisa que há alterações", async () => {
    renderizar();
    await userEvent.click(chave("Prisma obrigatório"));
    expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled();
    expect(screen.getByText("Alterações não salvas")).toBeInTheDocument();
  });

  it("voltar ao valor gravado desabilita Salvar de novo", async () => {
    renderizar();
    await userEvent.click(chave("Prisma obrigatório"));
    await userEvent.click(chave("Prisma obrigatório"));
    expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
  });

  it("salva preservando as opções que a tela não edita (serviços e câmera direta)", async () => {
    servico.updateConfiguracao.mockResolvedValue(undefined);
    renderizar({ ...PADRAO, servicos: true, recebimentoDigital: false, gorjetaDigital: false, entradaDiretoCamera: false });
    await userEvent.click(chave("Cor obrigatória"));
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() =>
      expect(servico.updateConfiguracao).toHaveBeenCalledWith({ modelo: true, cor: false, prisma: false, servicos: true, recebimentoDigital: false, gorjetaDigital: false, entradaDiretoCamera: false }),
    );
  });

  it("mostra Recebimento Digital desligado por padrão, com a frase do efeito", () => {
    renderizar();
    expect(chave("Recebimento Digital")).toHaveAttribute("aria-checked", "false");
    expect(chave("Recebimento Digital")).toHaveAccessibleDescription(/pagar por Pix pelo comprovante/);
  });

  it("ligar Recebimento Digital habilita Salvar e envia recebimentoDigital: true, preservando o resto", async () => {
    servico.updateConfiguracao.mockResolvedValue(undefined);
    renderizar({ ...PADRAO, servicos: true, entradaDiretoCamera: false });
    await userEvent.click(chave("Recebimento Digital"));
    expect(screen.getByText("Alterações não salvas")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() =>
      expect(servico.updateConfiguracao).toHaveBeenCalledWith({ modelo: true, cor: true, prisma: false, servicos: true, recebimentoDigital: true, gorjetaDigital: false, entradaDiretoCamera: false }),
    );
  });

  it("mostra Recebimento Digital ligado quando a empresa já o tem e desligar volta a enviar false", async () => {
    servico.updateConfiguracao.mockResolvedValue(undefined);
    renderizar({ ...PADRAO, recebimentoDigital: true });
    expect(chave("Recebimento Digital")).toHaveAttribute("aria-checked", "true");
    await userEvent.click(chave("Recebimento Digital"));
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(servico.updateConfiguracao).toHaveBeenCalledWith(expect.objectContaining({ recebimentoDigital: false })));
  });

  it("sem permissão de edição, Recebimento Digital fica só para leitura", () => {
    renderizar({ ...PADRAO, recebimentoDigital: true }, false);
    expect(chave("Recebimento Digital")).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Salvar" })).not.toBeInTheDocument();
  });

  it("mostra Gorjeta digital desligada por padrão, com a frase do efeito", () => {
    renderizar();
    expect(chave("Gorjeta digital")).toHaveAttribute("aria-checked", "false");
    expect(chave("Gorjeta digital")).toHaveAccessibleDescription(/gorjeta ao operador pelo recibo da saída/);
  });

  it("ligar a gorjeta digital habilita Salvar e envia gorjetaDigital: true, preservando o resto", async () => {
    servico.updateConfiguracao.mockResolvedValue(undefined);
    renderizar({ ...PADRAO, servicos: true, recebimentoDigital: true, entradaDiretoCamera: false });
    await userEvent.click(chave("Gorjeta digital"));
    expect(screen.getByText("Alterações não salvas")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() =>
      expect(servico.updateConfiguracao).toHaveBeenCalledWith({ modelo: true, cor: true, prisma: false, servicos: true, recebimentoDigital: true, gorjetaDigital: true, entradaDiretoCamera: false }),
    );
    expect(await screen.findByText("Configuração salva.")).toBeInTheDocument();
    expect(chave("Gorjeta digital")).toHaveAttribute("aria-checked", "true");
  });

  it("desligar a gorjeta digital ligada envia false", async () => {
    servico.updateConfiguracao.mockResolvedValue(undefined);
    renderizar({ ...PADRAO, gorjetaDigital: true });
    expect(chave("Gorjeta digital")).toHaveAttribute("aria-checked", "true");
    await userEvent.click(chave("Gorjeta digital"));
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(servico.updateConfiguracao).toHaveBeenCalledWith(expect.objectContaining({ gorjetaDigital: false })));
  });

  it("salvar outra opção mantém a gorjeta digital ligada", async () => {
    servico.updateConfiguracao.mockResolvedValue(undefined);
    renderizar({ ...PADRAO, gorjetaDigital: true });
    await userEvent.click(chave("Prisma obrigatório"));
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(servico.updateConfiguracao).toHaveBeenCalledWith(expect.objectContaining({ prisma: true, gorjetaDigital: true })));
  });

  it("sem permissão de edição, a gorjeta digital fica só para leitura", () => {
    renderizar({ ...PADRAO, gorjetaDigital: true }, false);
    expect(chave("Gorjeta digital")).toBeDisabled();
  });

  it("avisa que falta conectar a conta de recebimento, sem impedir de ligar a gorjeta", async () => {
    renderWithProviders(<ConfiguracaoEntradaForm initial={PADRAO} podeEditar semContaConectada />);
    expect(screen.getByText(/conecte uma conta em Receber pagamento online/)).toBeInTheDocument();
    expect(chave("Gorjeta digital")).toBeEnabled();
  });

  it("não mostra o aviso da conta quando ela está conectada ou não se sabe", () => {
    renderizar();
    expect(screen.queryByText(/conecte uma conta/)).not.toBeInTheDocument();
  });

  it("ligar Serviços habilita Salvar e envia servicos: true", async () => {
    servico.updateConfiguracao.mockResolvedValue(undefined);
    renderizar({ ...PADRAO, entradaDiretoCamera: false });
    expect(chave("Serviços (lava-rápido)")).toHaveAttribute("aria-checked", "false");
    await userEvent.click(chave("Serviços (lava-rápido)"));
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() =>
      expect(servico.updateConfiguracao).toHaveBeenCalledWith({ modelo: true, cor: true, prisma: false, servicos: true, recebimentoDigital: false, gorjetaDigital: false, entradaDiretoCamera: false }),
    );
  });

  it("mostra Serviços ligado quando a empresa já o usa e desliga ao salvar", async () => {
    servico.updateConfiguracao.mockResolvedValue(undefined);
    renderizar({ ...PADRAO, servicos: true });
    expect(chave("Serviços (lava-rápido)")).toHaveAttribute("aria-checked", "true");
    await userEvent.click(chave("Serviços (lava-rápido)"));
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(servico.updateConfiguracao).toHaveBeenCalledWith(expect.objectContaining({ servicos: false })));
  });

  it("salva os três campos, confirma e deixa de ter alterações", async () => {
    servico.updateConfiguracao.mockResolvedValue(undefined);
    renderizar();
    await userEvent.click(chave("Prisma obrigatório"));
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(servico.updateConfiguracao).toHaveBeenCalledWith({ modelo: true, cor: true, prisma: true, servicos: false, recebimentoDigital: false, gorjetaDigital: false, entradaDiretoCamera: true }));
    expect(await screen.findByText("Configuração salva.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Salvar" })).toBeDisabled();
    expect(chave("Prisma obrigatório")).toHaveAttribute("aria-checked", "true");
  });

  it("durante o envio trava as chaves e mostra Salvando…", async () => {
    servico.updateConfiguracao.mockReturnValue(new Promise(() => {}));
    renderizar();
    await userEvent.click(chave("Cor obrigatória"));
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));

    expect(await screen.findByRole("button", { name: "Salvando…" })).toBeDisabled();
    expect(chave("Cor obrigatória")).toBeDisabled();
  });

  it("erro ao salvar mostra o aviso e mantém o que foi marcado", async () => {
    servico.updateConfiguracao.mockRejectedValue(new ApiError("network"));
    renderizar();
    await userEvent.click(chave("Prisma obrigatório"));
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(chave("Prisma obrigatório")).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("button", { name: "Salvar" })).toBeEnabled();
  });

  it("somente leitura: chaves desabilitadas, selo e sem botão Salvar", () => {
    renderizar(PADRAO, false);
    expect(screen.getByText("Somente leitura")).toBeInTheDocument();
    expect(chave("Modelo obrigatório")).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Salvar" })).not.toBeInTheDocument();
  });
});
