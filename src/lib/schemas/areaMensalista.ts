import { z } from "zod";
import { isValidDocumento } from "@/lib/documento";
import { PASSWORD_MIN_LENGTH } from "@/lib/password";
import { TIPO_PESSOA } from "@/types/mensalista";

const novaSenha = z.string().min(PASSWORD_MIN_LENGTH, `A senha precisa ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`);

// O tipo de pessoa é escolhido na tela e decide a validação do documento.
export function erroDocumento(documento: string, juridica: boolean): string | null {
  const valido = isValidDocumento(documento, juridica ? TIPO_PESSOA.Juridica : TIPO_PESSOA.Fisica);
  return valido ? null : `Informe um ${juridica ? "CNPJ" : "CPF"} válido.`;
}

export const novaSenhaSchema = z
  .object({ senha: novaSenha, repeticao: z.string() })
  .refine((v) => v.senha === v.repeticao, { path: ["repeticao"], message: "As senhas não são iguais." });

export const trocarSenhaSchema = z
  .object({ senhaAtual: z.string().min(1, "Informe a senha atual."), senha: novaSenha, repeticao: z.string() })
  .refine((v) => v.senha === v.repeticao, { path: ["repeticao"], message: "As senhas não são iguais." });

// Primeira mensagem de erro de cada campo.
export function errosPorCampo(resultado: { success: boolean; error?: z.ZodError }): Record<string, string> {
  const erros: Record<string, string> = {};
  for (const issue of resultado.error?.issues ?? []) {
    const campo = String(issue.path[0] ?? "");
    erros[campo] ??= issue.message;
  }
  return erros;
}
