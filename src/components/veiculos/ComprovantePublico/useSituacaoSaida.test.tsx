import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/errors";
import type { SituacaoComprovante } from "@/types/veiculo";

vi.mock("@/lib/api/services/patio", () => ({ consultarSituacaoComprovante: vi.fn() }));

import { consultarSituacaoComprovante } from "@/lib/api/services/patio";
import { useSituacaoSaida } from "./useSituacaoSaida";

const noPatio: SituacaoComprovante = { situacao: 1, tokenRecibo: null, dataHoraSaida: null };
const comRecibo: SituacaoComprovante = { situacao: 2, tokenRecibo: "ABCD1234", dataHoraSaida: "2026-11-29T13:26:00" };
const semValor: SituacaoComprovante = { situacao: 2, tokenRecibo: null, dataHoraSaida: "2026-11-29T13:26:00" };

const consultar = vi.mocked(consultarSituacaoComprovante);

let oculta = false;
function definirOculta(valor: boolean) {
  oculta = valor;
  document.dispatchEvent(new Event("visibilitychange"));
}

async function avancar(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

function montar(opcoes: { ativo?: boolean; pixConfirmado?: boolean } = {}) {
  return renderHook((props) => useSituacaoSaida("227SUSYV", props), {
    initialProps: { ativo: true, pixConfirmado: false, ...opcoes },
  });
}

describe("useSituacaoSaida", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    consultar.mockResolvedValue(noPatio);
    oculta = false;
    Object.defineProperty(document, "hidden", { configurable: true, get: () => oculta });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("consulta logo ao abrir e não muda nada com o veículo no pátio", async () => {
    const { result } = montar();
    await avancar(0);
    expect(consultar).toHaveBeenCalledTimes(1);
    expect(consultar).toHaveBeenCalledWith("227SUSYV");
    expect(result.current.desfecho).toBeNull();
  });

  it("não consulta enquanto inativo", async () => {
    montar({ ativo: false });
    await avancar(60_000);
    expect(consultar).not.toHaveBeenCalled();
  });

  it("segue o ritmo de 5 s, 15 s e 30 s", async () => {
    window.dispatchEvent(new Event("pointerdown"));
    montar();
    await avancar(0);
    expect(consultar).toHaveBeenCalledTimes(1);

    // Primeiros 2 minutos: a cada 5 s (24 consultas depois da primeira).
    await avancar(120_000);
    expect(consultar).toHaveBeenCalledTimes(25);

    // Até 5 minutos: a cada 15 s (12 consultas em 3 minutos).
    await avancar(180_000);
    expect(consultar).toHaveBeenCalledTimes(25 + 12);
  });

  it("depois de 5 minutos consulta a cada 30 s", async () => {
    montar();
    await avancar(300_000);
    const ate5min = consultar.mock.calls.length;
    await avancar(60_000);
    expect(consultar.mock.calls.length - ate5min).toBe(2);
  });

  it("para com a aba oculta e, ao voltar, consulta na hora e recomeça a 5 s", async () => {
    montar();
    await avancar(0);
    await act(async () => definirOculta(true));
    consultar.mockClear();
    await avancar(60_000);
    expect(consultar).not.toHaveBeenCalled();

    await act(async () => definirOculta(false));
    await avancar(0);
    expect(consultar).toHaveBeenCalledTimes(1);
    await avancar(5_000);
    expect(consultar).toHaveBeenCalledTimes(2);
  });

  it("não consulta ao abrir com a aba oculta, só quando ela aparece", async () => {
    oculta = true;
    montar();
    await avancar(30_000);
    expect(consultar).not.toHaveBeenCalled();
    await act(async () => definirOculta(false));
    await avancar(0);
    expect(consultar).toHaveBeenCalledTimes(1);
  });

  it("para depois de 10 minutos sem interação e retoma a 5 s quando o cliente toca", async () => {
    montar();
    await avancar(10 * 60_000 + 60_000);
    consultar.mockClear();
    await avancar(5 * 60_000);
    expect(consultar).not.toHaveBeenCalled();

    await act(async () => {
      window.dispatchEvent(new Event("pointerdown"));
    });
    await avancar(0);
    expect(consultar).toHaveBeenCalledTimes(1);
    await avancar(5_000);
    expect(consultar).toHaveBeenCalledTimes(2);
  });

  it("a rolagem também retoma a verificação parada", async () => {
    montar();
    await avancar(11 * 60_000 + 60_000);
    consultar.mockClear();
    await act(async () => {
      window.dispatchEvent(new Event("scroll"));
    });
    await avancar(0);
    expect(consultar).toHaveBeenCalledTimes(1);
  });

  it("interagir com a verificação ativa não reinicia o ritmo", async () => {
    montar();
    await avancar(300_000);
    const antes = consultar.mock.calls.length;
    await act(async () => {
      window.dispatchEvent(new Event("pointerdown"));
    });
    await avancar(30_000);
    expect(consultar.mock.calls.length - antes).toBe(1);
  });

  it("volta ao ritmo de 5 s quando o Pix é confirmado", async () => {
    const { rerender } = montar();
    await avancar(300_000);
    consultar.mockClear();

    rerender({ ativo: true, pixConfirmado: true });
    await avancar(0);
    expect(consultar).toHaveBeenCalledTimes(1);
    await avancar(5_000);
    expect(consultar).toHaveBeenCalledTimes(2);
  });

  it("devolve o recibo e para de consultar", async () => {
    consultar.mockResolvedValue(comRecibo);
    const { result } = montar();
    await avancar(0);
    expect(result.current.desfecho).toEqual({ tipo: "recibo", tokenRecibo: "ABCD1234" });
    await avancar(60_000);
    expect(consultar).toHaveBeenCalledTimes(1);
  });

  it("devolve a saída sem valor e para de consultar", async () => {
    consultar.mockResolvedValue(semValor);
    const { result } = montar();
    await avancar(0);
    expect(result.current.desfecho).toEqual({ tipo: "sem-valor", dataHoraSaida: "2026-11-29T13:26:00" });
    await avancar(60_000);
    expect(consultar).toHaveBeenCalledTimes(1);
  });

  it("detecta a saída numa rodada seguinte", async () => {
    consultar.mockResolvedValueOnce(noPatio).mockResolvedValue(comRecibo);
    const { result } = montar();
    await avancar(0);
    expect(result.current.desfecho).toBeNull();
    await avancar(5_000);
    expect(result.current.desfecho).toEqual({ tipo: "recibo", tokenRecibo: "ABCD1234" });
  });

  it("ignora limite de consultas e falha de rede e tenta na próxima rodada", async () => {
    consultar
      .mockRejectedValueOnce(new ApiError("rate_limited", undefined, 429))
      .mockRejectedValueOnce(new ApiError("network"))
      .mockResolvedValue(comRecibo);
    const { result } = montar();
    await avancar(0);
    expect(result.current.desfecho).toBeNull();
    await avancar(5_000);
    expect(result.current.desfecho).toBeNull();
    await avancar(5_000);
    expect(result.current.desfecho).toEqual({ tipo: "recibo", tokenRecibo: "ABCD1234" });
  });

  it("para de vez quando o ticket não é encontrado", async () => {
    consultar.mockRejectedValue(new ApiError("not_found", undefined, 404));
    const { result } = montar();
    await avancar(0);
    await avancar(120_000);
    expect(consultar).toHaveBeenCalledTimes(1);
    expect(result.current.desfecho).toBeNull();
  });

  it("ao desmontar não deixa timer nem consulta em segundo plano", async () => {
    const { unmount } = montar();
    await avancar(0);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    consultar.mockClear();
    await avancar(120_000);
    expect(consultar).not.toHaveBeenCalled();
  });

  it("descarta a resposta que chega depois de desmontar", async () => {
    let responder: (valor: SituacaoComprovante) => void = () => {};
    consultar.mockReturnValue(new Promise((resolver) => (responder = resolver)));
    const { result, unmount } = montar();
    await avancar(0);
    unmount();
    await act(async () => responder(comRecibo));
    expect(result.current.desfecho).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
});
