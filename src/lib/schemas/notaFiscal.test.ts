import { describe, expect, it } from "vitest";
import { desfazerSchema, lancamentoSchema, NOTA_EMAIL_MAX, NOTA_PDF_MAX_BYTES, solicitarNotaSchema } from "./notaFiscal";

const valido = { email: "maria@exemplo.com", pessoaJuridica: false, documento: "", nome: "" };
const empresa = { ...valido, pessoaJuridica: true, nome: "Empresa Exemplo LTDA" };

function erros(entrada: unknown) {
  const result = solicitarNotaSchema.safeParse(entrada);
  const porCampo: Record<string, string> = {};
  if (!result.success) {
    // O formulário mostra a primeira mensagem de cada campo.
    for (const issue of result.error.issues) {
      porCampo[String(issue.path[0])] ??= issue.message;
    }
  }
  return porCampo;
}

describe("solicitarNotaSchema: pessoa física", () => {
  it("aceita só o e-mail, com o CPF vazio", () => {
    expect(solicitarNotaSchema.safeParse(valido).success).toBe(true);
  });

  it("aceita CPF válido, com e sem máscara", () => {
    expect(solicitarNotaSchema.safeParse({ ...valido, nome: "Maria Souza", documento: "529.982.247-25" }).success).toBe(true);
    expect(solicitarNotaSchema.safeParse({ ...valido, nome: "Maria Souza", documento: "52998224725" }).success).toBe(true);
  });

  it("com CPF informado, o nome é obrigatório", () => {
    expect(erros({ ...valido, documento: "529.982.247-25" }).nome).toBe("Informe o nome");
    expect(erros({ ...valido, documento: "529.982.247-25", nome: "   " }).nome).toBe("Informe o nome");
  });

  it("recusa CPF inválido, repetido ou incompleto", () => {
    for (const documento of ["111.111.111-11", "529.982.247-24", "123"]) {
      expect(erros({ ...valido, documento }).documento).toBe("CPF inválido");
    }
  });

  it("um CNPJ não vale como CPF", () => {
    expect(erros({ ...valido, documento: "11.222.333/0001-81" }).documento).toBe("CPF inválido");
  });
});

describe("solicitarNotaSchema: pessoa jurídica", () => {
  it("a razão social é obrigatória", () => {
    expect(erros({ ...empresa, nome: "", documento: "11.222.333/0001-81" }).nome).toBe("Informe a razão social");
  });

  it("o CNPJ é obrigatório", () => {
    expect(erros({ ...empresa, documento: "" }).documento).toBe("Informe o CNPJ");
    expect(erros({ ...empresa, documento: "   " }).documento).toBe("Informe o CNPJ");
  });

  it("aceita CNPJ válido, com e sem máscara, inclusive o alfanumérico", () => {
    expect(solicitarNotaSchema.safeParse({ ...empresa, documento: "11.222.333/0001-81" }).success).toBe(true);
    expect(solicitarNotaSchema.safeParse({ ...empresa, documento: "11222333000181" }).success).toBe(true);
    expect(solicitarNotaSchema.safeParse({ ...empresa, documento: "12.ABC.345/01DE-35" }).success).toBe(true);
  });

  it("recusa CNPJ inválido, e um CPF não vale como CNPJ", () => {
    expect(erros({ ...empresa, documento: "11.222.333/0001-82" }).documento).toBe("CNPJ inválido");
    expect(erros({ ...empresa, documento: "529.982.247-25" }).documento).toBe("CNPJ inválido");
    expect(erros({ ...empresa, documento: "123" }).documento).toBe("CNPJ inválido");
  });

  it("e-mail inválido e CNPJ ausente aparecem juntos, cada um no seu campo", () => {
    expect(erros({ email: "maria@", pessoaJuridica: true, documento: "", nome: "Empresa Exemplo LTDA" })).toEqual({
      email: "Informe um e-mail válido",
      documento: "Informe o CNPJ",
    });
  });
});

describe("solicitarNotaSchema: e-mail", () => {
  it("é obrigatório, mesmo só com espaços", () => {
    expect(erros({ ...valido, email: "" }).email).toBe("Informe o e-mail");
    expect(erros({ ...valido, email: "   " }).email).toBe("Informe o e-mail");
  });

  it("recusa e-mail fora do formato", () => {
    for (const email of ["maria", "maria@", "maria@exemplo", "ma ria@exemplo.com"]) {
      expect(erros({ ...valido, email }).email).toBe("Informe um e-mail válido");
    }
  });

  it("limita o e-mail a 150 caracteres", () => {
    const limite = `${"a".repeat(NOTA_EMAIL_MAX - "@exemplo.com".length)}@exemplo.com`;
    expect(limite).toHaveLength(NOTA_EMAIL_MAX);
    expect(solicitarNotaSchema.safeParse({ ...valido, email: limite }).success).toBe(true);
    expect(erros({ ...valido, email: `a${limite}` }).email).toBe("Use no máximo 150 caracteres");
  });
});

describe("lancamentoSchema", () => {
  const valido = { nome: "", documento: "", numero: "1042", data: "2020-01-02", codigo: "", chave: "", pdf: null };
  const erros = (values: unknown) => {
    const resultado = lancamentoSchema.safeParse(values);
    return resultado.success ? {} : Object.fromEntries([...resultado.error.issues].reverse().map((issue) => [issue.path[0], issue.message]));
  };

  it("aceita só número e data", () => {
    expect(lancamentoSchema.safeParse(valido).success).toBe(true);
  });

  it("exige número e data", () => {
    expect(erros({ ...valido, numero: " ", data: "" })).toEqual({ numero: "Informe o número da nota.", data: "Informe a data de emissão." });
  });

  it("recusa número com letras e data futura", () => {
    expect(erros({ ...valido, numero: "A1" }).numero).toBe("Use só números.");
    expect(erros({ ...valido, data: "2999-01-01" }).data).toBe("A data não pode ser futura.");
  });

  it("documento é opcional, mas válido quando informado (CPF, CNPJ)", () => {
    expect(erros({ ...valido, documento: "529.982.247-25" })).toEqual({});
    expect(erros({ ...valido, documento: "11.222.333/0001-81" })).toEqual({});
    expect(erros({ ...valido, documento: "111.111.111-11" }).documento).toBe("Documento inválido. Confira os números.");
  });

  it("chave opcional, com 50 caracteres quando preenchida", () => {
    expect(erros({ ...valido, chave: "1".repeat(50) })).toEqual({});
    expect(erros({ ...valido, chave: "123" }).chave).toBe("A chave tem 50 caracteres.");
  });

  it("PDF: só application/pdf e até 5 MB", () => {
    const pdf = new File(["x"], "n.pdf", { type: "application/pdf" });
    const png = new File(["x"], "n.png", { type: "image/png" });
    const grande = new File([new Uint8Array(NOTA_PDF_MAX_BYTES + 1)], "g.pdf", { type: "application/pdf" });
    expect(erros({ ...valido, pdf })).toEqual({});
    expect(erros({ ...valido, pdf: png }).pdf).toBe("Envie um arquivo PDF.");
    expect(erros({ ...valido, pdf: grande }).pdf).toBe("O PDF pode ter no máximo 5 MB.");
  });
});

describe("desfazerSchema", () => {
  it("exige o motivo e limita o tamanho", () => {
    expect(desfazerSchema.safeParse({ motivo: "  " }).success).toBe(false);
    expect(desfazerSchema.safeParse({ motivo: "Número errado" }).success).toBe(true);
    expect(desfazerSchema.safeParse({ motivo: "a".repeat(256) }).success).toBe(false);
  });
});
