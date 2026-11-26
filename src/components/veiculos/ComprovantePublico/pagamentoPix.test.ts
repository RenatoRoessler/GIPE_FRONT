import { describe, expect, it } from "vitest";
import type { ComprovanteCliente } from "@/types/veiculo";
import {
  CONSULTA_FORA_DA_TELA_PIX_MS,
  CONSULTA_LIMITADA_MS,
  CONSULTA_TELA_PIX_MS,
  diferencaRelogio,
  estadoDoCodigo,
  estaPago,
  formatarContagem,
  intervaloDeConsultaMs,
  minutosAteLimite,
  minutosEntre,
  pixPendente,
  segundosRestantes,
  telaEfetiva,
} from "./pagamentoPix";

const AGORA = new Date("2026-11-24T12:19:00").getTime();

describe("diferencaRelogio", () => {
  it("é zero quando o aparelho está certo", () => {
    expect(diferencaRelogio("2026-11-24T12:19:00", AGORA)).toBe(0);
  });

  it("é positiva com o aparelho atrasado e negativa com o aparelho adiantado", () => {
    expect(diferencaRelogio("2026-11-24T12:19:30", AGORA)).toBe(30_000);
    expect(diferencaRelogio("2026-11-24T12:18:00", AGORA)).toBe(-60_000);
  });

  it("aceita a data com 7 casas decimais e com 6", () => {
    expect(diferencaRelogio("2026-11-24T12:19:01.3565059", AGORA)).toBe(1_356);
    expect(diferencaRelogio("2026-11-24T12:19:01.356506", AGORA)).toBe(1_356);
  });

  it("sem data válida não corrige nada", () => {
    expect(diferencaRelogio(null, AGORA)).toBe(0);
    expect(diferencaRelogio("lixo", AGORA)).toBe(0);
  });
});

describe("segundosRestantes e estadoDoCodigo", () => {
  it("conta os segundos até a validade, arredondando para cima, e nunca fica negativo", () => {
    expect(segundosRestantes("2026-11-24T12:29:00", AGORA)).toBe(600);
    expect(segundosRestantes("2026-11-24T12:19:00.500", AGORA)).toBe(1);
    expect(segundosRestantes("2026-11-24T12:00:00", AGORA)).toBe(0);
    expect(segundosRestantes(null, AGORA)).toBeNull();
  });

  it("classifica o código em válido, expirando (até 60 s) e expirado", () => {
    expect(estadoDoCodigo(600)).toBe("valido");
    expect(estadoDoCodigo(61)).toBe("valido");
    expect(estadoDoCodigo(60)).toBe("expirando");
    expect(estadoDoCodigo(1)).toBe("expirando");
    expect(estadoDoCodigo(0)).toBe("expirado");
    expect(estadoDoCodigo(null)).toBe("expirado");
  });
});

describe("formatarContagem", () => {
  it.each([
    [582, "09:42"],
    [60, "01:00"],
    [5, "00:05"],
    [0, "00:00"],
    [-3, "00:00"],
  ])("%i segundos viram %s", (segundos, texto) => {
    expect(formatarContagem(segundos)).toBe(texto);
  });
});

describe("minutosAteLimite e minutosEntre", () => {
  it("conta os minutos até o fim da cobertura, para cima, ou nulo se o valor não sobe mais", () => {
    expect(minutosAteLimite("2026-11-24T12:32:00", AGORA)).toBe(13);
    expect(minutosAteLimite("2026-11-24T12:19:10", AGORA)).toBe(1);
    expect(minutosAteLimite("2026-11-24T12:00:00", AGORA)).toBe(0);
    expect(minutosAteLimite(null, AGORA)).toBeNull();
  });

  it("mede o intervalo entre duas datas", () => {
    expect(minutosEntre("2026-11-24T12:19:00", "2026-11-24T13:26:00")).toBe(67);
    expect(minutosEntre(null, "2026-11-24T13:26:00")).toBeNull();
  });
});

describe("telaEfetiva", () => {
  it("sem escolha, abre no ticket, ou direto em pago se já foi pago", () => {
    expect(telaEfetiva(false, null)).toBe("ticket");
    expect(telaEfetiva(true, null)).toBe("pago");
  });

  it("na tela do Pix, o pagamento confirmado leva a pago", () => {
    expect(telaEfetiva(false, "pix")).toBe("pix");
    expect(telaEfetiva(true, "pix")).toBe("pago");
  });

  it("no ticket, mesmo pago, continua no ticket (que mostra o selo)", () => {
    expect(telaEfetiva(true, "ticket")).toBe("ticket");
  });
});

describe("estaPago", () => {
  it("só com status 2", () => {
    const base = { token: "AB12CD34" } as ComprovanteCliente;
    expect(estaPago(base)).toBe(false);
    expect(estaPago({ ...base, pagamentoDigital: { disponivel: true, status: 1 } })).toBe(false);
    expect(estaPago({ ...base, pagamentoDigital: { disponivel: true, status: 2 } })).toBe(true);
  });
});

describe("pixPendente", () => {
  const comprovante = { token: "AB12CD34", dataHoraConsulta: "2026-11-24T12:19:00" } as ComprovanteCliente;
  const pedido = { status: 1, valor: 5, cobreAte: null, copiaECola: "x", expiraEm: "2026-11-24T12:29:00", idPix: null } as const;
  const entrada = { recebidoEmMs: AGORA, agoraLocalMs: AGORA };

  it("sem comprovante ou já pago, não há o que consultar", () => {
    expect(pixPendente({ ...entrada, comprovante: undefined, pedido })).toBe(false);
    expect(pixPendente({ ...entrada, comprovante: { ...comprovante, pagamentoDigital: { disponivel: true, status: 2 } }, pedido })).toBe(false);
  });

  it("com o código gerado e ainda válido, está pendente", () => {
    expect(pixPendente({ ...entrada, comprovante, pedido })).toBe(true);
  });

  it("com o código vencido, deixa de estar pendente", () => {
    expect(pixPendente({ ...entrada, agoraLocalMs: AGORA + 11 * 60_000, comprovante, pedido })).toBe(false);
  });

  it("usa o relógio do servidor, não o do aparelho adiantado", () => {
    // Aparelho 20 min adiantado: pelo relógio dele o código já venceu, pelo do servidor ainda vale.
    expect(pixPendente({ recebidoEmMs: AGORA + 20 * 60_000, agoraLocalMs: AGORA + 20 * 60_000, comprovante, pedido })).toBe(true);
  });

  it("sem pedido em memória, vale o status que o back informa", () => {
    expect(pixPendente({ ...entrada, comprovante: { ...comprovante, pagamentoDigital: { disponivel: true, status: 1 } }, pedido: null })).toBe(true);
    expect(pixPendente({ ...entrada, comprovante: { ...comprovante, pagamentoDigital: { disponivel: true } }, pedido: null })).toBe(false);
    expect(pixPendente({ ...entrada, comprovante, pedido: null })).toBe(false);
  });
});

describe("intervaloDeConsultaMs", () => {
  it("sem Pix pendente não consulta sozinho", () => {
    expect(intervaloDeConsultaMs({ tela: "ticket", pendente: false, limitado: false })).toBe(false);
    expect(intervaloDeConsultaMs({ tela: "pix", pendente: false, limitado: true })).toBe(false);
  });

  it("consulta mais rápido na tela do Pix e mais espaçado fora dela", () => {
    expect(intervaloDeConsultaMs({ tela: "pix", pendente: true, limitado: false })).toBe(CONSULTA_TELA_PIX_MS);
    expect(intervaloDeConsultaMs({ tela: "ticket", pendente: true, limitado: false })).toBe(CONSULTA_FORA_DA_TELA_PIX_MS);
  });

  it("quando o servidor limita as consultas, espaça mais em qualquer tela", () => {
    expect(intervaloDeConsultaMs({ tela: "pix", pendente: true, limitado: true })).toBe(CONSULTA_LIMITADA_MS);
    expect(intervaloDeConsultaMs({ tela: "ticket", pendente: true, limitado: true })).toBe(CONSULTA_LIMITADA_MS);
  });
});
