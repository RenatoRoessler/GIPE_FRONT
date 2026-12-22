import { z } from "zod";
import { isValidCPF } from "@/lib/cpf";
import { isValidCnpjAlfanumerico, isValidDocumentoAuto } from "@/lib/documento";
import { isValidEmail } from "@/lib/email";

export const NOTA_EMAIL_MAX = 150;
export const NOTA_NOME_MAX = 150;

// O valor não faz parte do formulário: vem do recibo e o back exige que seja igual a ele.
export const solicitarNotaSchema = z
  .object({
    email: z
      .string()
      .trim()
      .min(1, "Informe o e-mail")
      .max(NOTA_EMAIL_MAX, `Use no máximo ${NOTA_EMAIL_MAX} caracteres`)
      .refine(isValidEmail, "Informe um e-mail válido"),
    // Desmarcado é pessoa física; marcado, pessoa jurídica.
    pessoaJuridica: z.boolean(),
    documento: z.string().trim(),
    // Nome da pessoa (CPF) ou razão social (CNPJ): obrigatório sempre que houver documento.
    nome: z.string().trim().max(NOTA_NOME_MAX, `Use no máximo ${NOTA_NOME_MAX} caracteres`),
  })
  .superRefine((values, ctx) => {
    const { documento, pessoaJuridica, nome } = values;
    if (pessoaJuridica || documento !== "") {
      if (nome === "") {
        ctx.addIssue({ code: "custom", path: ["nome"], message: pessoaJuridica ? "Informe a razão social" : "Informe o nome" });
      }
    }
    if (pessoaJuridica) {
      // Empresa: o CNPJ é obrigatório e precisa ser válido.
      if (documento === "") {
        ctx.addIssue({ code: "custom", path: ["documento"], message: "Informe o CNPJ" });
      } else if (!isValidCnpjAlfanumerico(documento)) {
        ctx.addIssue({ code: "custom", path: ["documento"], message: "CNPJ inválido" });
      }
      return;
    }
    // Pessoa física: o CPF é opcional, mas se informado precisa ser válido.
    if (documento !== "" && !isValidCPF(documento)) {
      ctx.addIssue({ code: "custom", path: ["documento"], message: "CPF inválido" });
    }
  });

export type SolicitarNotaValues = z.infer<typeof solicitarNotaSchema>;

export const NOTA_CODIGO_MAX = 150;
export const NOTA_CHAVE_TAMANHO = 50;
export const NOTA_MOTIVO_MAX = 255;
export const NOTA_PDF_MAX_BYTES = 5 * 1024 * 1024;

function hojeIso(): string {
  const agora = new Date();
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  const dia = String(agora.getDate()).padStart(2, "0");
  return `${agora.getFullYear()}-${mes}-${dia}`;
}

// Lançar ou editar a nota: só número e data são obrigatórios; nome, documento, código, chave e PDF são opcionais.
export const lancamentoSchema = z.object({
  nome: z.string().trim().max(NOTA_NOME_MAX, `Use no máximo ${NOTA_NOME_MAX} caracteres`),
  documento: z
    .string()
    .trim()
    .refine((valor) => valor === "" || isValidDocumentoAuto(valor), "Documento inválido. Confira os números."),
  numero: z
    .string()
    .trim()
    .min(1, "Informe o número da nota.")
    .regex(/^\d+$/, "Use só números."),
  data: z
    .string()
    .min(1, "Informe a data de emissão.")
    .refine((valor) => valor <= hojeIso(), "A data não pode ser futura."),
  codigo: z.string().trim().max(NOTA_CODIGO_MAX, `Use no máximo ${NOTA_CODIGO_MAX} caracteres`),
  chave: z
    .string()
    .trim()
    .refine((valor) => valor === "" || valor.length === NOTA_CHAVE_TAMANHO, `A chave tem ${NOTA_CHAVE_TAMANHO} caracteres.`),
  pdf: z
    .custom<File | null>((valor) => valor === null || valor instanceof File)
    .refine((arquivo) => arquivo === null || arquivo.type === "application/pdf", "Envie um arquivo PDF.")
    .refine((arquivo) => arquivo === null || arquivo.size <= NOTA_PDF_MAX_BYTES, "O PDF pode ter no máximo 5 MB."),
});

export type LancamentoValues = z.infer<typeof lancamentoSchema>;

export const desfazerSchema = z.object({
  motivo: z.string().trim().min(1, "Informe o motivo.").max(NOTA_MOTIVO_MAX, `Use no máximo ${NOTA_MOTIVO_MAX} caracteres`),
});

export type DesfazerValues = z.infer<typeof desfazerSchema>;
