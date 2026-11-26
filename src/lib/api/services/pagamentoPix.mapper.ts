import type { PagamentoDigital, PagamentoDigitalStatus, PagamentoPixPedido } from "@/types/veiculo";
import { ApiError } from "../errors";
import { toNumber, toText } from "./mapperUtils";

// Nomes do back na resposta de POST /Patio/comprovante/cliente/pagamento (confirmados com uma resposta real):
// `pixCopiaCola` (código copia e cola) e `pixExpiracao` (quando o código deixa de valer). O resto do app só enxerga os
// tipos de `@/types/veiculo`. `pagamentoDigitalId` é o id interno do pagamento, não o id do Pix (E2E): não vira `idPix`.
const CHAVES_COPIA_E_COLA = ["pixCopiaCola"];
const CHAVES_VALIDADE = ["pixExpiracao"];

type Bruto = Record<string, unknown>;

function comoObjeto(valor: unknown): Bruto | null {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor) ? (valor as Bruto) : null;
}

function primeiroTexto(bruto: Bruto, chaves: string[]): string | null {
  for (const chave of chaves) {
    const texto = toText(bruto[chave]);
    if (texto) {
      return texto;
    }
  }
  return null;
}

function toStatus(valor: unknown): PagamentoDigitalStatus | null {
  const numero = toNumber(valor);
  return numero === 1 || numero === 2 ? numero : null;
}

// Campo ausente continua `undefined` (não informado); presente e vazio vira `null` (ex.: valor que não sobe mais).
function textoOuNulo(bruto: Bruto, chave: string): string | null | undefined {
  return chave in bruto ? toText(bruto[chave]) : undefined;
}

export function fromPagamentoDigital(valor: unknown): PagamentoDigital | undefined {
  const bruto = comoObjeto(valor);
  if (!bruto) {
    return undefined;
  }
  const digital: PagamentoDigital = { disponivel: bruto.disponivel === true };
  if ("status" in bruto) {
    digital.status = toStatus(bruto.status);
  }
  if ("valor" in bruto) {
    digital.valor = toNumber(bruto.valor);
  }
  const cobreAte = textoOuNulo(bruto, "cobreAte");
  if (cobreAte !== undefined) {
    digital.cobreAte = cobreAte;
  }
  const pagoEm = textoOuNulo(bruto, "pagoEm");
  if (pagoEm !== undefined) {
    digital.pagoEm = pagoEm;
  }
  const idPix = textoOuNulo(bruto, "idPix");
  if (idPix !== undefined) {
    digital.idPix = idPix;
  }
  return digital;
}

// Sem o código copia e cola ou sem a validade, o Pix não pode ser usado: a resposta é tratada como falha do servidor.
export function fromPagamentoPixPedido(valor: unknown): PagamentoPixPedido {
  const bruto = comoObjeto(valor);
  const copiaECola = bruto ? primeiroTexto(bruto, CHAVES_COPIA_E_COLA) : null;
  const expiraEm = bruto ? primeiroTexto(bruto, CHAVES_VALIDADE) : null;
  const pagamentoValor = bruto ? toNumber(bruto.valor) : null;
  if (!bruto || !copiaECola || !expiraEm || pagamentoValor === null) {
    throw new ApiError("server", "Resposta de pagamento inválida.");
  }
  return {
    status: toStatus(bruto.status) ?? 1,
    valor: pagamentoValor,
    cobreAte: toText(bruto.cobreAte),
    copiaECola,
    expiraEm,
    idPix: toText(bruto.idPix),
  };
}
