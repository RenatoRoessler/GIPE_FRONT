"use client";

import { useStore } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { formatDate } from "@/components/caixa/format";
import { useAppForm, zodFieldErrors } from "@/components/form";
import { ErroSemPermissao } from "@/components/layout/ErroSemPermissao";
import { AccordionItem } from "@/components/ui/Accordion";
import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { InlineNotice } from "@/components/ui/InlineNotice";
import { Skeleton } from "@/components/ui/Skeleton";
import { Toast } from "@/components/ui/Toast";
import { useToast } from "@/hooks/useToast";
import { isForbiddenError } from "@/lib/api/errors";
import { getConfiguracaoNota, salvarConfiguracaoNota } from "@/lib/api/services/notaFiscal";
import { formatDocumentoAuto } from "@/lib/documento";
import { marcarNotaFiscalConfigurada } from "@/lib/implantacao";
import {
  configuracaoFiscalSchema,
  DISCRIMINACAO_MAX,
  INSCRICAO_MAX,
  toPayload,
  valoresIniciais,
  type ConfiguracaoFiscalValues,
} from "@/lib/schemas/configuracaoFiscal";
import { AMBIENTE_NFSE, MODO_EMISSAO, PADRAO_NFSE, REGIME_TRIBUTARIO, type ConfiguracaoNota } from "@/types/notaFiscal";
import { Acoes, Corpo, Emitente, Estado, Grade } from "./NotaFiscalSecao.styles";

export const CONFIGURACAO_NOTA_KEY = ["nota-fiscal", "configuracao"] as const;

const PADROES = [
  { value: String(PADRAO_NFSE.Nacional), label: "Emissor Nacional", detail: "Emito no portal nacional (gov.br) e registro no Murel" },
  { value: String(PADRAO_NFSE.Municipal), label: "Portal da prefeitura", detail: "Emito no site da prefeitura e registro no Murel" },
];

const AMBIENTES = [
  { value: String(AMBIENTE_NFSE.Producao), label: "Produção", detail: "Notas com valor fiscal" },
  { value: String(AMBIENTE_NFSE.ProducaoRestrita), label: "Produção restrita", detail: "Só para testes, sem valor fiscal" },
];

const REGIMES = [
  { value: REGIME_TRIBUTARIO.NaoOptanteSimples, label: "Não optante do Simples" },
  { value: REGIME_TRIBUTARIO.Mei, label: "MEI" },
  { value: REGIME_TRIBUTARIO.MeEppSimples, label: "ME/EPP do Simples" },
];

const NOME_DO_CAMPO: Record<string, string> = {
  regimeTributario: "regime tributário",
  codigoMunicipioIbge: "município",
  codigoTributacaoNacional: "código de tributação nacional",
};

function resumo(config: ConfiguracaoNota): string {
  if (!config.configurada) return "Não configurada";
  const onde = config.padraoNfse === PADRAO_NFSE.Municipal ? "Portal da prefeitura" : "Emissor Nacional";
  return `${onde} · ${config.ambiente === AMBIENTE_NFSE.ProducaoRestrita ? "Produção restrita" : "Produção"}`;
}

function Formulario({ config }: { config: ConfiguracaoNota }) {
  const queryClient = useQueryClient();
  const { toast, showToast, dismissToast } = useToast();
  const automatico = config.modoEmissao === MODO_EMISSAO.Automatico;

  const mutation = useMutation({
    mutationFn: (values: ConfiguracaoFiscalValues) => salvarConfiguracaoNota(toPayload(values, config)),
    onSuccess: async (_data, values) => {
      form.reset(values);
      marcarNotaFiscalConfigurada();
      await queryClient.invalidateQueries({ queryKey: CONFIGURACAO_NOTA_KEY });
      showToast("Configuração de nota fiscal salva.");
    },
  });

  const form = useAppForm({
    defaultValues: valoresIniciais(config),
    validators: {
      onChange: ({ value }) => {
        const result = configuracaoFiscalSchema(automatico).safeParse(value);
        return result.success ? undefined : zodFieldErrors(result);
      },
    },
    onSubmit: ({ value }) => mutation.mutate(value),
  });

  const alterado = useStore(form.store, (state) => state.isDirty);
  const padrao = useStore(form.store, (state) => state.values.padrao);
  const salvando = mutation.isPending;
  const sugeridos = config.camposSugeridos.map((campo) => NOME_DO_CAMPO[campo]).filter(Boolean);

  return (
    <Corpo>
      {sugeridos.length > 0 && (
        <InlineNotice variant="warning">Preenchemos {sugeridos.join(", ")} a partir do CNPJ e do CEP. Confira com o seu contador antes de salvar.</InlineNotice>
      )}
      <Emitente>
        <dt>CNPJ</dt>
        <dd>{config.cnpj ? formatDocumentoAuto(config.cnpj) : "—"}</dd>
        <dt>Razão social</dt>
        <dd>{config.razaoSocial ?? "—"}</dd>
        <dt>Certificado A1</dt>
        <dd>{config.possuiCertificado ? `Enviado${config.certificadoValidade ? `, válido até ${formatDate(config.certificadoValidade)}` : ""}` : "Não enviado"}</dd>
      </Emitente>

      <form.AppField name="padrao">
        {(field) => <field.OptionField legend="Onde a nota é emitida" options={PADROES} columns={2} disabled={salvando} />}
      </form.AppField>
      <InlineNotice variant="neutral">
        {automatico && padrao === String(PADRAO_NFSE.Nacional)
          ? "Emissão automática ativa: o Murel emite com o certificado A1. Para alterar o modo, fale com o suporte."
          : "A nota é emitida no portal e registrada no Murel. A emissão automática, com o certificado A1, chega em breve."}
      </InlineNotice>
      <form.AppField name="ambiente">
        {(field) => <field.OptionField legend="Ambiente" options={AMBIENTES} columns={2} disabled={salvando} />}
      </form.AppField>

      <Grade>
        <form.AppField name="regime">
          {(field) => (
            <field.SelectField label={automatico ? "Regime tributário" : "Regime tributário (opcional)"} disabled={salvando}>
              <option value="">Selecione</option>
              {REGIMES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </field.SelectField>
          )}
        </form.AppField>
        <form.AppField name="municipio">
          {(field) => (
            <field.TextField
              label={automatico ? "Município (código IBGE)" : "Município (código IBGE, opcional)"}
              inputMode="numeric"
              maxLength={7}
              autoComplete="off"
              format={(valor) => valor.replace(/\D/g, "")}
              hint="7 dígitos"
              disabled={salvando}
            />
          )}
        </form.AppField>
        <form.AppField name="tributacaoNacional">
          {(field) => (
            <field.TextField
              label="Código de tributação nacional"
              inputMode="numeric"
              maxLength={6}
              autoComplete="off"
              format={(valor) => valor.replace(/\D/g, "")}
              hint="6 dígitos. Estacionamento: 110101"
              disabled={salvando}
            />
          )}
        </form.AppField>
        <form.AppField name="tributacaoMunicipal">
          {(field) => (
            <field.TextField
              label="Código de tributação municipal"
              inputMode="numeric"
              maxLength={3}
              autoComplete="off"
              format={(valor) => valor.replace(/\D/g, "")}
              hint="Até 3 dígitos, quando o município exige"
              disabled={salvando}
            />
          )}
        </form.AppField>
        <form.AppField name="nbs">
          {(field) => (
            <field.TextField label="Código NBS" inputMode="numeric" maxLength={9} autoComplete="off" format={(valor) => valor.replace(/\D/g, "")} hint="9 dígitos" disabled={salvando} />
          )}
        </form.AppField>
        <form.AppField name="inscricao">
          {(field) => <field.TextField label="Inscrição municipal" maxLength={INSCRICAO_MAX} autoComplete="off" disabled={salvando} />}
        </form.AppField>
        <form.AppField name="aliquota">
          {(field) => (
            <field.TextField label="Alíquota do ISS (%)" inputMode="decimal" autoComplete="off" format={(valor) => valor.replace(/[^\d.,]/g, "")} hint="De 0 a 100, até 2 casas" disabled={salvando} />
          )}
        </form.AppField>
      </Grade>

      <form.AppField name="issRetido">{(field) => <field.SwitchField label="ISS retido pelo tomador" disabled={salvando} />}</form.AppField>
      <form.AppField name="discriminacao">
        {(field) => <field.TextareaField label="Discriminação padrão do serviço" rows={3} limite={DISCRIMINACAO_MAX} disabled={salvando} />}
      </form.AppField>

      {mutation.isError && <ErrorBanner role="alert">{mutation.error.message}</ErrorBanner>}
      <Acoes>
        <Button
          type="button"
          variant="secondary"
          disabled={!alterado || salvando}
          onClick={() => {
            form.reset();
            mutation.reset();
          }}
        >
          Descartar alterações
        </Button>
        <Button type="button" disabled={!alterado || salvando} onClick={() => void form.handleSubmit()}>
          {salvando ? "Salvando..." : "Salvar nota fiscal"}
        </Button>
      </Acoes>
      {toast && <Toast message={toast.message} variant={toast.variant} onDismiss={dismissToast} />}
    </Corpo>
  );
}

export interface NotaFiscalGrupoProps {
  // Id do item, para o atalho de seção rolar até ele.
  id?: string;
}

// Grupo "Nota fiscal" da edição da empresa (um item do acordeão da empresa). Começa fechado e só consulta o back ao abrir: sem configuração salva,
// a consulta chama serviços externos (CNPJ e CEP) e pode levar alguns segundos.
export function NotaFiscalGrupo({ id }: NotaFiscalGrupoProps) {
  const [aberto, setAberto] = useState(false);
  const configuracao = useQuery({ queryKey: CONFIGURACAO_NOTA_KEY, queryFn: getConfiguracaoNota, enabled: aberto, refetchOnWindowFocus: false });

  return (
    <>
      <AccordionItem
        id={id}
        title="Nota fiscal"
        summary={configuracao.data ? resumo(configuracao.data) : "Como a empresa emite a nota de serviço"}
        open={aberto}
        onOpenChange={setAberto}
      >
        {configuracao.isPending ? (
          <div role="status" aria-label="Carregando configuração de nota fiscal">
            <Skeleton height="320px" />
          </div>
        ) : configuracao.isError && isForbiddenError(configuracao.error) ? (
          <ErroSemPermissao />
        ) : configuracao.isError ? (
          <Estado>
            <ErrorBanner role="alert">Não foi possível carregar a configuração. {configuracao.error.message}</ErrorBanner>
            <Button type="button" variant="secondary" onClick={() => void configuracao.refetch()} disabled={configuracao.isFetching}>
              Tentar novamente
            </Button>
          </Estado>
        ) : (
          <Formulario config={configuracao.data} />
        )}
      </AccordionItem>
    </>
  );
}
