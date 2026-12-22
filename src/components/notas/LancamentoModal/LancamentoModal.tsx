"use client";

import { useStore } from "@tanstack/react-form";
import { useId, useRef, useState } from "react";
import { useAppForm, zodFieldErrors } from "@/components/form";
import { Button } from "@/components/ui/Button";
import { ArquivoCampo } from "@/components/ui/ArquivoCampo";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { Modal } from "@/components/ui/Modal";
import { formatDocumentoAuto, normalizeDocumento } from "@/lib/documento";
import { formatDataInput } from "@/lib/periodo";
import { NOTA_CHAVE_TAMANHO, NOTA_CODIGO_MAX, NOTA_NOME_MAX, lancamentoSchema, type LancamentoValues } from "@/lib/schemas/notaFiscal";
import type { LancamentoPayload, NotaFiscal } from "@/types/notaFiscal";
import { textoCopiar } from "../notas";
import { ResumoPedido } from "../ResumoPedido";
import { useEditarLancamento, useLancarNota } from "../useNotas";
import { Campos, Chave, Copiar, Form } from "./LancamentoModal.styles";

export type ModoLancamento = "lancar" | "editar";

export interface LancamentoModalProps {
  nota: NotaFiscal;
  modo: ModoLancamento;
  onClose: () => void;
  // Chamado depois que o back aceitou, com o que foi enviado.
  onSalvo: (modo: ModoLancamento, dados: LancamentoPayload) => void;
}

// Erros do back que são do número da nota (repetido): vão para o campo, não para o topo.
const ERRO_DO_NUMERO = /n[uú]mero|chave|repetid|j[aá] (foi )?lan[cç]ad[ao] em outra/i;

function valoresIniciais(nota: NotaFiscal, modo: ModoLancamento): LancamentoValues {
  const emissao = nota.dataEmissaoNfse ?? nota.dataLancamento;
  return {
    nome: nota.nome ?? "",
    documento: nota.documento ? formatDocumentoAuto(nota.documento) : "",
    numero: modo === "editar" ? (nota.numeroNfse ?? "") : "",
    data: modo === "editar" && emissao ? emissao.slice(0, 10) : formatDataInput(new Date()),
    codigo: modo === "editar" ? (nota.codigoVerificacao ?? "") : "",
    chave: modo === "editar" ? (nota.chaveAcesso ?? "") : "",
    pdf: null,
  };
}

function toPayload(values: LancamentoValues): LancamentoPayload {
  return {
    numero: values.numero,
    dataEmissao: values.data,
    nome: values.nome,
    documento: values.documento,
    codigoVerificacao: values.codigo,
    chaveAcesso: values.chave,
    pdf: values.pdf,
  };
}

export function LancamentoModal({ nota, modo, onClose, onSalvo }: LancamentoModalProps) {
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [copia, setCopia] = useState<"idle" | "ok" | "erro">("idle");
  const lancar = useLancarNota();
  const editar = useEditarLancamento();
  const mutation = modo === "editar" ? editar : lancar;
  const editando = modo === "editar";

  const form = useAppForm({
    defaultValues: valoresIniciais(nota, modo),
    validators: {
      onChange: ({ value }) => {
        const result = lancamentoSchema.safeParse(value);
        return result.success ? undefined : zodFieldErrors(result);
      },
    },
    onSubmit: async ({ value }) => {
      if (nota.notaFiscalId === null) return;
      const dados = toPayload(value);
      try {
        await mutation.mutateAsync({ id: nota.notaFiscalId, dados });
        onSalvo(modo, dados);
      } catch (error) {
        const mensagem = error instanceof Error ? error.message : "";
        if (ERRO_DO_NUMERO.test(mensagem)) {
          form.setFieldMeta("numero", (meta) => ({ ...meta, isTouched: true, errorMap: { ...meta.errorMap, onSubmit: mensagem } }));
          requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
        }
      }
    },
  });

  const nome = useStore(form.store, (state) => state.values.nome);
  const documento = useStore(form.store, (state) => state.values.documento);
  const enviando = mutation.isPending;
  const erroNoCampo = mutation.isError && ERRO_DO_NUMERO.test(mutation.error.message);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    mutation.reset();
    void form.handleSubmit().then(() => {
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
    });
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(textoCopiar(nota, nome, documento));
      setCopia("ok");
    } catch {
      setCopia("erro");
    }
  }

  return (
    <Modal
      open
      size="md"
      title={editando ? "Editar lançamento" : "Lançar nota"}
      onClose={enviando ? () => {} : onClose}
      closeOnBackdrop={false}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose} disabled={enviando}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} disabled={enviando}>
            {enviando ? "Enviando…" : editando ? "Salvar alterações" : "Confirmar lançamento"}
          </Button>
        </>
      }
    >
      {mutation.isError && !erroNoCampo && <ErrorBanner role="alert">{mutation.error.message}</ErrorBanner>}
      <Form ref={formRef} id={formId} noValidate onSubmit={handleSubmit}>
        <ResumoPedido nota={nota} />
        {!editando && (
          <Copiar>
            <Button type="button" variant="secondary" size="sm" onClick={() => void copiar()}>
              {copia === "ok" ? "Dados copiados" : copia === "erro" ? "Não foi possível copiar" : "Copiar dados para emitir"}
            </Button>
            <p>Emita a nota no portal e depois informe os dados dela aqui.</p>
          </Copiar>
        )}
        <Campos>
          <form.AppField name="nome">
            {(field) => <field.TextField label="Nome ou razão social (opcional)" autoComplete="off" maxLength={NOTA_NOME_MAX} disabled={enviando} />}
          </form.AppField>
          <form.AppField name="documento">
            {(field) => (
              <field.TextField
                label="CPF ou CNPJ (opcional)"
                autoComplete="off"
                format={(valor) => (normalizeDocumento(valor).length >= 11 ? formatDocumentoAuto(valor) : valor)}
                disabled={enviando}
              />
            )}
          </form.AppField>
          <form.AppField name="numero">
            {(field) => <field.TextField label="Número da nota" inputMode="numeric" autoComplete="off" disabled={enviando} />}
          </form.AppField>
          <form.AppField name="data">
            {(field) => <field.TextField label="Data de emissão" type="date" max={formatDataInput(new Date())} disabled={enviando} />}
          </form.AppField>
        </Campos>
        <form.AppField name="codigo">
          {(field) => <field.TextField label="Código de verificação (opcional)" autoComplete="off" maxLength={NOTA_CODIGO_MAX} disabled={enviando} />}
        </form.AppField>
        <Chave>
          <form.AppField name="chave">
            {(field) => (
              <field.TextField
                label="Chave de acesso (opcional)"
                autoComplete="off"
                maxLength={NOTA_CHAVE_TAMANHO}
                hint={`${NOTA_CHAVE_TAMANHO} caracteres, da nota nacional.`}
                disabled={enviando}
              />
            )}
          </form.AppField>
        </Chave>
        <form.AppField name="pdf">
          {(field) => {
            const erro = field.state.meta.errors[0];
            return (
              <ArquivoCampo
                label="PDF da nota (opcional)"
                accept="application/pdf"
                hint="Até 5 MB."
                value={field.state.value}
                onChange={field.handleChange}
                error={typeof erro === "string" ? erro : undefined}
                disabled={enviando}
              />
            );
          }}
        </form.AppField>
        {editando && <p>Se não anexar um novo PDF, o anterior continua valendo.</p>}
        {/* Botão padrão do formulário: faz o Enter enviar mesmo com o botão no rodapé do modal. */}
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </Form>
    </Modal>
  );
}
