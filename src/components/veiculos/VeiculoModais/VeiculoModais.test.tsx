import { renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithTheme } from "@/test/render";

// Os modais em si são testados à parte: aqui só interessa quando o host os abre e o que ele faz com o aviso.
vi.mock("../EntradaVeiculoModal", () => ({
  EntradaVeiculoModal: ({
    onClose,
    onSuccess,
    onDarSaida,
    placaInicial,
  }: {
    onClose: () => void;
    onSuccess: (message: string) => void;
    onDarSaida: (busca: { tipo: "placa"; valor: string }) => void;
    placaInicial?: string;
  }) => (
    <div role="dialog" aria-label="Modal de entrada">
      {placaInicial && <span>entrada com {placaInicial}</span>}
      <button type="button" onClick={() => onDarSaida({ tipo: "placa", valor: "ABC1D23" })}>
        dar saída da placa
      </button>
      <button type="button" onClick={() => onSuccess("Entrada registrada.")}>
        concluir entrada
      </button>
      <button type="button" onClick={onClose}>
        fechar entrada
      </button>
    </div>
  ),
}));
vi.mock("../SaidaVeiculoModal", () => ({
  SaidaVeiculoModal: ({
    onClose,
    onSuccess,
    buscaInicial,
  }: {
    onClose: () => void;
    onSuccess: (message: string) => void;
    buscaInicial?: { tipo: string; valor: string };
  }) => (
    <div role="dialog" aria-label="Modal de saída">
      {buscaInicial && <span>saída direta de {buscaInicial.valor}</span>}
      <button type="button" onClick={() => onSuccess("Saída realizada com sucesso.")}>
        concluir saída
      </button>
      <button type="button" onClick={onClose}>
        fechar saída
      </button>
    </div>
  ),
}));

import { useVeiculoModais, VeiculoModaisProvider } from ".";

function Gatilhos() {
  const { abrirEntrada, abrirSaida, abrirEntradaComPlaca, abrirSaidaDireta } = useVeiculoModais();
  return (
    <>
      <button type="button" onClick={() => abrirEntradaComPlaca("QWE4R56")}>
        abrir entrada com placa
      </button>
      <button type="button" onClick={() => abrirSaidaDireta({ tipo: "placa", valor: "HZB5188" })}>
        abrir saída direta
      </button>
      <button type="button" onClick={abrirEntrada}>
        abrir entrada
      </button>
      <button type="button" onClick={abrirSaida}>
        abrir saída
      </button>
    </>
  );
}

function renderHost() {
  return renderWithTheme(
    <VeiculoModaisProvider>
      <Gatilhos />
    </VeiculoModaisProvider>,
  );
}

describe("VeiculoModaisProvider", () => {
  it("não mostra nenhum modal até alguém pedir", () => {
    renderHost();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("abre e fecha o modal de entrada", async () => {
    const user = userEvent.setup();
    renderHost();

    await user.click(screen.getByRole("button", { name: "abrir entrada" }));
    expect(screen.getByRole("dialog", { name: "Modal de entrada" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Modal de saída" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "fechar entrada" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("abre e fecha o modal de saída", async () => {
    const user = userEvent.setup();
    renderHost();

    await user.click(screen.getByRole("button", { name: "abrir saída" }));
    expect(screen.getByRole("dialog", { name: "Modal de saída" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Modal de entrada" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "fechar saída" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("dar saída pela entrada troca o modal e abre a saída já com a placa escolhida", async () => {
    const user = userEvent.setup();
    renderHost();

    await user.click(screen.getByRole("button", { name: "abrir entrada" }));
    await user.click(screen.getByRole("button", { name: "dar saída da placa" }));

    expect(screen.queryByRole("dialog", { name: "Modal de entrada" })).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Modal de saída" })).toBeInTheDocument();
    expect(screen.getByText("saída direta de ABC1D23")).toBeInTheDocument();
  });

  it("abrir a saída pelo menu depois não reaproveita a placa da vez anterior", async () => {
    const user = userEvent.setup();
    renderHost();

    await user.click(screen.getByRole("button", { name: "abrir entrada" }));
    await user.click(screen.getByRole("button", { name: "dar saída da placa" }));
    await user.click(screen.getByRole("button", { name: "fechar saída" }));
    await user.click(screen.getByRole("button", { name: "abrir saída" }));

    expect(screen.getByRole("dialog", { name: "Modal de saída" })).toBeInTheDocument();
    expect(screen.queryByText(/saída direta de/)).not.toBeInTheDocument();
  });

  it("abre a entrada já com a placa da faixa do portão, e a entrada seguinte, pelo menu, vem em branco", async () => {
    const user = userEvent.setup();
    renderHost();

    await user.click(screen.getByRole("button", { name: "abrir entrada com placa" }));
    expect(screen.getByText("entrada com QWE4R56")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "fechar entrada" }));
    await user.click(screen.getByRole("button", { name: "abrir entrada" }));
    expect(screen.queryByText(/^entrada com/)).not.toBeInTheDocument();
  });

  it("abre a saída direta de um veículo do pátio escolhido na faixa do portão", async () => {
    const user = userEvent.setup();
    renderHost();

    await user.click(screen.getByRole("button", { name: "abrir saída direta" }));
    expect(screen.getByRole("dialog", { name: "Modal de saída" })).toBeInTheDocument();
    expect(screen.getByText("saída direta de HZB5188")).toBeInTheDocument();
  });

  it("permite abrir o outro modal depois de fechar o primeiro", async () => {
    const user = userEvent.setup();
    renderHost();

    await user.click(screen.getByRole("button", { name: "abrir entrada" }));
    await user.click(screen.getByRole("button", { name: "fechar entrada" }));
    await user.click(screen.getByRole("button", { name: "abrir saída" }));
    expect(screen.getByRole("dialog", { name: "Modal de saída" })).toBeInTheDocument();
  });

  it("mostra o aviso de sucesso do modal e ele sobrevive ao fechamento do modal", async () => {
    const user = userEvent.setup();
    renderHost();

    await user.click(screen.getByRole("button", { name: "abrir entrada" }));
    await user.click(screen.getByRole("button", { name: "concluir entrada" }));
    await user.click(screen.getByRole("button", { name: "fechar entrada" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("Entrada registrada.")).toBeInTheDocument();
  });

  it("o aviso da saída também aparece", async () => {
    const user = userEvent.setup();
    renderHost();

    await user.click(screen.getByRole("button", { name: "abrir saída" }));
    await user.click(screen.getByRole("button", { name: "concluir saída" }));
    expect(screen.getByText("Saída realizada com sucesso.")).toBeInTheDocument();
  });
});

describe("useVeiculoModais", () => {
  it("lança um erro claro fora do provider", () => {
    const erro = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => renderHook(() => useVeiculoModais())).toThrow("useVeiculoModais precisa estar dentro de <VeiculoModaisProvider>.");
    erro.mockRestore();
  });
});
