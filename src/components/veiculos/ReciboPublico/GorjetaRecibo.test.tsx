import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithTheme } from "@/test/render";
import type { GorjetaRecibo as Dados } from "@/types/veiculo";
import { GorjetaRecibo, type GorjetaReciboProps } from "./GorjetaRecibo";

const base: Dados = { operador: "Marcos", sugestoes: [1, 2, 5], valorMinimo: 1, valorMaximo: 100, disponivel: true, gorjetaId: null, valor: null, status: null };

function renderizar(props: Partial<GorjetaReciboProps> = {}) {
  const onEscolher = vi.fn();
  const onLimparErro = vi.fn();
  const user = userEvent.setup();
  renderWithTheme(<GorjetaRecibo gorjeta={base} gerando={false} erro={null} onEscolher={onEscolher} onLimparErro={onLimparErro} {...props} />);
  return { user, onEscolher, onLimparErro };
}

const botaoPrincipal = () => screen.getByRole("button", { name: /Dar gorjeta|Escolha um valor|Gerando Pix/ });

describe("GorjetaRecibo", () => {
  it("não mostra nada sem o bloco da gorjeta", () => {
    renderizar({ gorjeta: null });
    expect(screen.queryByLabelText("Gorjeta para o operador")).not.toBeInTheDocument();
    renderizar({ gorjeta: undefined });
    expect(screen.queryByLabelText("Gorjeta para o operador")).not.toBeInTheDocument();
  });

  it("não mostra nada quando o prazo acabou e não há gorjeta paga", () => {
    renderizar({ gorjeta: { ...base, disponivel: false } });
    expect(screen.queryByLabelText("Gorjeta para o operador")).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("oferece as sugestões do back e Outro, com o botão pedindo um valor", () => {
    renderizar();
    expect(screen.getByText(/Gostou do atendimento de/)).toHaveTextContent("Marcos");
    expect(screen.getByRole("radio", { name: "R$ 1" })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: "R$ 2" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "R$ 5" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Outro" })).toBeInTheDocument();
    expect(botaoPrincipal()).toBeDisabled();
    expect(botaoPrincipal()).toHaveTextContent("Escolha um valor");
  });

  it("escolher uma sugestão habilita o botão com o valor e envia esse valor", async () => {
    const { user, onEscolher } = renderizar();
    await user.click(screen.getByRole("radio", { name: "R$ 2" }));
    expect(botaoPrincipal()).toHaveTextContent(/Dar gorjeta de R\$\s*2,00/);
    await user.click(botaoPrincipal());
    expect(onEscolher).toHaveBeenCalledWith(2);
  });

  it("Outro mostra o campo com foco e os limites, e envia o valor digitado", async () => {
    const { user, onEscolher } = renderizar();
    await user.click(screen.getByRole("radio", { name: "Outro" }));
    const campo = screen.getByLabelText("Outro valor");
    expect(campo).toHaveFocus();
    expect(screen.getByText(/Entre R\$\s*1,00 e R\$\s*100,00/)).toBeInTheDocument();
    expect(botaoPrincipal()).toBeDisabled();

    await user.type(campo, "7,5");
    expect(botaoPrincipal()).toHaveTextContent(/Dar gorjeta de R\$\s*7,50/);
    await user.click(botaoPrincipal());
    expect(onEscolher).toHaveBeenCalledWith(7.5);
  });

  it("valor fora da faixa mostra os limites e bloqueia o botão", async () => {
    const { user, onEscolher } = renderizar();
    await user.click(screen.getByRole("radio", { name: "Outro" }));
    await user.type(screen.getByLabelText("Outro valor"), "500");
    expect(screen.getByText(/Informe um valor entre R\$\s*1,00 e R\$\s*100,00/)).toBeInTheDocument();
    expect(botaoPrincipal()).toBeDisabled();
    await user.click(botaoPrincipal());
    expect(onEscolher).not.toHaveBeenCalled();
  });

  it("trocar a escolha limpa o erro anterior", async () => {
    const { user, onLimparErro } = renderizar({ erro: "falha" });
    await user.click(screen.getByRole("radio", { name: "R$ 5" }));
    expect(onLimparErro).toHaveBeenCalled();
  });

  it("enquanto gera o Pix, trava as escolhas e o botão", () => {
    renderizar({ gerando: true });
    expect(screen.getByRole("button", { name: "Gerando Pix..." })).toBeDisabled();
    expect(screen.getByRole("radio", { name: "R$ 2" })).toBeDisabled();
  });

  it.each([
    ["indisponivel", "Não foi possível gerar o Pix. Tente novamente."],
    ["limite", "Muitas tentativas. Aguarde um instante e tente de novo."],
    ["falha", "Não foi possível gerar o Pix. Verifique sua conexão e tente novamente."],
  ] as const)("mostra o erro %s como alerta", (erro, texto) => {
    renderizar({ erro });
    expect(screen.getByRole("alert")).toHaveTextContent(texto);
  });

  it("sem conta de recebimento avisa de forma neutra e deixa escolher de novo", async () => {
    const { user } = renderizar({ erro: "sem-conta" });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Não conseguimos gerar o pagamento agora. Tente de novo mais tarde.");
    await user.click(screen.getByRole("radio", { name: "R$ 1" }));
    expect(botaoPrincipal()).toBeEnabled();
  });

  describe("gorjeta pendente", () => {
    const pendente = { ...base, gorjetaId: 9, valor: 2, status: 1 as const };

    it("mostra o valor aguardando pagamento e retoma o mesmo valor", async () => {
      const { user, onEscolher } = renderizar({ gorjeta: pendente });
      expect(screen.getByText(/R\$\s*2,00/)).toBeInTheDocument();
      expect(screen.getByText(/aguardando pagamento/)).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Continuar pagando" }));
      expect(onEscolher).toHaveBeenCalledWith(2);
    });

    it("Escolher outro valor volta para a escolha", async () => {
      const { user } = renderizar({ gorjeta: pendente });
      await user.click(screen.getByRole("button", { name: "Escolher outro valor" }));
      expect(screen.getByRole("radio", { name: "R$ 5" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Continuar pagando" })).not.toBeInTheDocument();
    });

    it("com o prazo encerrado, não oferece pagar", () => {
      renderizar({ gorjeta: { ...pendente, disponivel: false } });
      expect(screen.queryByRole("button", { name: "Continuar pagando" })).not.toBeInTheDocument();
    });
  });

  describe("gorjeta paga", () => {
    it("mostra só o agradecimento, sem nova escolha, mesmo com o prazo encerrado", () => {
      renderizar({ gorjeta: { ...base, gorjetaId: 9, valor: 2, status: 2, disponivel: false } });
      expect(screen.getByRole("status")).toHaveTextContent(/Gorjeta de R\$\s*2,00 enviada ao Marcos\. Obrigado!/);
      expect(screen.queryByRole("radio")).not.toBeInTheDocument();
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });
  });
});
