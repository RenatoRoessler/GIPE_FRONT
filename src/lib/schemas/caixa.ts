import { z } from "zod";
import { formatMoeda } from "@/components/caixa/format";
import { parseMaskedMoney, parseMoney } from "@/lib/money";

const INVALID_MONEY = "Informe um valor válido, ex.: 15,00";

function moneyField(requiredMessage: string) {
  return z
    .string()
    .trim()
    .min(1, requiredMessage)
    .refine((value) => !Number.isNaN(parseMoney(value)), INVALID_MONEY);
}

// Valor de um campo com máscara de moeda (a conferência): "R$ 1.250" é 1250. Vazio vale zero; negativo ou texto é recusado.
const maskedMoneyField = z
  .string()
  .trim()
  .refine((value) => value === "" || !Number.isNaN(parseMaskedMoney(value)), INVALID_MONEY);

export const fundoCaixaSchema = z.object({
  fundoCaixa: moneyField("Informe o fundo de caixa"),
});

// O limite é conveniência de tela; a regra autoritativa é a do backend.
export function createSangriaSchema(disponivel: number | null) {
  return z.object({
    valor: moneyField("Informe o valor da retirada").refine(
      (value) => parseMoney(value) > 0,
      "O valor deve ser maior que zero",
    ).refine(
      (value) => disponivel === null || parseMoney(value) <= disponivel,
      `O valor passa do que pode ser retirado (${formatMoeda(disponivel ?? 0)}). O fundo de caixa fica na gaveta.`,
    ),
    observacao: z.string().trim().min(1, "Informe o motivo da retirada"),
  });
}

// Conferência do turno: fundo na gaveta, dinheiro e maquininha (Pix + cartões somados). Todos opcionais.
export const conferenciaSchema = z.object({
  fundoCaixa: maskedMoneyField,
  dinheiro: maskedMoneyField,
  maquininha: maskedMoneyField,
  observacao: z.string().trim(),
});

// Período do histórico de caixas (yyyy-MM-dd); as duas datas são opcionais.
export const periodoSchema = z
  .object({ dataInicio: z.string().trim(), dataFim: z.string().trim() })
  .refine((value) => value.dataInicio === "" || value.dataFim === "" || value.dataInicio <= value.dataFim, {
    path: ["dataInicio"],
    message: "A data inicial não pode ser depois da final",
  });

export type ConferenciaFormValues = z.infer<typeof conferenciaSchema>;
