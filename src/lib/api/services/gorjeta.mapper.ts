import type { GorjetaEscolhida, GorjetaRecibo, GorjetaStatus } from "@/types/veiculo";
import { ApiError } from "../errors";
import { toNumber, toText } from "./mapperUtils";

// Sugestões do back quando o bloco não as traz (padrão do contrato: 1, 2 e 5).
export const SUGESTOES_PADRAO = [1, 2, 5];
const MINIMO_PADRAO = 1;
const MAXIMO_PADRAO = 100;

type Bruto = Record<string, unknown>;

function comoObjeto(valor: unknown): Bruto | null {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor) ? (valor as Bruto) : null;
}

function toStatus(valor: unknown): GorjetaStatus | null {
  const numero = toNumber(valor);
  return numero === 1 || numero === 2 ? numero : null;
}

function sugestoesValidas(valor: unknown): number[] {
  const lista = Array.isArray(valor) ? valor.map(toNumber).filter((n): n is number => n !== null && n > 0) : [];
  return lista.length > 0 ? lista : SUGESTOES_PADRAO;
}

// [A CONFIRMAR com o back] Nomes lidos da descrição do endpoint (sem schema de resposta). Sem o operador não há o que mostrar:
// o bloco inteiro é tratado como ausente.
export function fromGorjetaRecibo(valor: unknown): GorjetaRecibo | null {
  const bruto = comoObjeto(valor);
  const operador = bruto ? toText(bruto.operador) : null;
  if (!bruto || !operador) {
    return null;
  }
  const minimo = toNumber(bruto.valorMinimo);
  const maximo = toNumber(bruto.valorMaximo);
  const faixaValida = minimo !== null && maximo !== null && minimo > 0 && maximo >= minimo;
  return {
    operador,
    sugestoes: sugestoesValidas(bruto.sugestoes),
    valorMinimo: faixaValida ? minimo : MINIMO_PADRAO,
    valorMaximo: faixaValida ? maximo : MAXIMO_PADRAO,
    disponivel: bruto.disponivel === true,
    gorjetaId: toNumber(bruto.gorjetaId),
    valor: toNumber(bruto.valor),
    status: toStatus(bruto.status),
  };
}

// Resposta de POST /Gorjeta/cliente. `pixCopiaCola` nulo = empresa sem conta de recebimento conectada (sem Pix, não é erro).
// Um código sem validade (ou o contrário) não pode ser usado: a resposta é tratada como falha do servidor.
// [A CONFIRMAR com o back] Nomes `gorjetaId`, `valor` e `status` (os do Pix seguem os do ticket).
export function fromGorjetaEscolhida(valor: unknown, valorPedido: number): GorjetaEscolhida {
  const bruto = comoObjeto(valor);
  if (!bruto) {
    throw new ApiError("server", "Resposta de gorjeta inválida.");
  }
  const copiaECola = toText(bruto.pixCopiaCola);
  const expiraEm = toText(bruto.pixExpiracao);
  const gorjetaId = toNumber(bruto.gorjetaId);
  if (!copiaECola && !expiraEm) {
    return { gorjetaId, pedido: null };
  }
  if (!copiaECola || !expiraEm) {
    throw new ApiError("server", "Resposta de gorjeta inválida.");
  }
  return {
    gorjetaId,
    pedido: {
      status: toStatus(bruto.status) ?? 1,
      valor: toNumber(bruto.valor) ?? valorPedido,
      cobreAte: null,
      copiaECola,
      expiraEm,
      idPix: null,
    },
  };
}
