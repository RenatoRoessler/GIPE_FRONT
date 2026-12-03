import { describe, expect, it } from "vitest";
import { erroDocumento, errosPorCampo, novaSenhaSchema, trocarSenhaSchema } from "./areaMensalista";

describe("esquemas da área do mensalista", () => {
  it("valida CPF e CNPJ alfanumérico conforme o tipo de pessoa", () => {
    expect(erroDocumento("529.982.247-25", false)).toBeNull();
    expect(erroDocumento("12.ABC.345/01DE-35", true)).toBeNull();
    expect(erroDocumento("111", false)).toBe("Informe um CPF válido.");
    expect(erroDocumento("529.982.247-25", true)).toBe("Informe um CNPJ válido.");
  });

  it("exige 8 caracteres e senhas iguais", () => {
    expect(novaSenhaSchema.safeParse({ senha: "12345678", repeticao: "12345678" }).success).toBe(true);
    expect(errosPorCampo(novaSenhaSchema.safeParse({ senha: "123", repeticao: "123" })).senha).toContain("8");
    expect(errosPorCampo(trocarSenhaSchema.safeParse({ senhaAtual: "", senha: "12345678", repeticao: "x" }))).toMatchObject({
      senhaAtual: "Informe a senha atual.",
      repeticao: "As senhas não são iguais.",
    });
  });
});
