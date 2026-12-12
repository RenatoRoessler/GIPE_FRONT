"use client";

import { useStore } from "@tanstack/react-form";
import { useEffect, useState } from "react";
import { formatDateTime } from "@/components/caixa/format";
import { useAppForm } from "@/components/form";
import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { InlineNotice } from "@/components/ui/InlineNotice";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Text } from "@/components/ui/Text";
import { Toast } from "@/components/ui/Toast";
import { useToast } from "@/hooks/useToast";
import type { Configuracao, ConfiguracaoValues } from "@/types/configuracao";
import { useSalvarConfiguracao } from "../useConfiguracao";
import { Auditoria, Cartao, Efeito, Fieldset, Legenda, Linha, Linhas, Rodape } from "./ConfiguracaoEntradaForm.styles";

// O que a tela edita: os dados da entrada e os interruptores de serviços, recebimento digital e gorjeta digital. A câmera direta só é preservada.
type Valores = ConfiguracaoValues & { servicos: boolean; recebimentoDigital: boolean; gorjetaDigital: boolean };

const OPCOES: { campo: keyof ConfiguracaoValues; rotulo: string; efeito: string }[] = [
  { campo: "modelo", rotulo: "Modelo obrigatório", efeito: "Pede o modelo do carro (ex.: Corolla)." },
  { campo: "cor", rotulo: "Cor obrigatória", efeito: "Pede a cor do carro." },
  { campo: "prisma", rotulo: "Prisma obrigatório", efeito: "Pede o número do prisma (de 1 a 999). Mensalista pode entrar sem ele." },
];

const OPCAO_SERVICOS = {
  campo: "servicos",
  rotulo: "Serviços (lava-rápido)",
  efeito: "Permite acrescentar serviços, como lavagem, aos veículos no pátio. Desligado, o módulo Serviços não aceita novos serviços nos veículos.",
} as const;

const OPCAO_RECEBIMENTO_DIGITAL = {
  campo: "recebimentoDigital",
  rotulo: "Recebimento Digital",
  efeito:
    "Permite ao cliente pagar por Pix pelo comprovante, antes de chegar à saída. Só funciona com a conta de recebimento conectada; desligado, o comprovante não mostra o pagamento por Pix.",
} as const;

const OPCAO_GORJETA_DIGITAL = {
  campo: "gorjetaDigital",
  rotulo: "Gorjeta digital",
  efeito:
    "O cliente pode dar gorjeta ao operador pelo recibo da saída, pagando por Pix. O valor vai para a conta de recebimento do estacionamento, com uma parte retida pelo Murel.",
} as const;

export interface ConfiguracaoEntradaFormProps {
  initial: Configuracao;
  // Sem permissão de edição a tela só mostra os valores.
  podeEditar: boolean;
  // A conta de recebimento ainda não foi conectada: a gorjeta pode ser ligada, mas o cliente não consegue pagar o Pix.
  semContaConectada?: boolean;
}

export function ConfiguracaoEntradaForm({ initial, podeEditar, semContaConectada = false }: ConfiguracaoEntradaFormProps) {
  const { toast, showToast, dismissToast } = useToast();
  const salvar = useSalvarConfiguracao();
  const [gravada, setGravada] = useState<Valores>({
    modelo: initial.modelo,
    cor: initial.cor,
    prisma: initial.prisma,
    servicos: initial.servicos,
    recebimentoDigital: initial.recebimentoDigital,
    gorjetaDigital: initial.gorjetaDigital,
  });

  const form = useAppForm({
    defaultValues: gravada,
    onSubmit: async ({ value }) => {
      // O PUT leva a configuração inteira: o que esta tela não edita segue como está.
      await salvar.mutateAsync({ ...value, entradaDiretoCamera: initial.entradaDiretoCamera }).then(
        () => {
          setGravada(value);
          form.reset(value);
          showToast("Configuração salva.");
        },
        () => {
          // O erro fica em `salvar.error`, mostrado no banner; o que foi marcado é mantido.
        },
      );
    },
  });

  // Conectar a conta de recebimento liga o recebimento digital fora deste formulário: sem refletir aqui, o próximo
  // Salvar o desligaria. As outras marcações ainda não salvas são mantidas.
  const { recebimentoDigital } = initial;
  const [recebimentoAnterior, setRecebimentoAnterior] = useState(recebimentoDigital);
  if (recebimentoAnterior !== recebimentoDigital) {
    setRecebimentoAnterior(recebimentoDigital);
    setGravada({ ...gravada, recebimentoDigital });
  }
  useEffect(() => {
    form.setFieldValue("recebimentoDigital", recebimentoDigital);
  }, [recebimentoDigital, form]);

  const valores = useStore(form.store, (state) => state.values);
  const alterado = [...OPCOES, OPCAO_SERVICOS, OPCAO_RECEBIMENTO_DIGITAL, OPCAO_GORJETA_DIGITAL].some(({ campo }) => valores[campo] !== gravada[campo]);
  const salvando = salvar.isPending;

  return (
    <Cartao
      aria-label="Entrada de veículos"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (podeEditar) {
          void form.handleSubmit();
        }
      }}
    >
      <Fieldset>
        <Legenda>
          Dados obrigatórios na entrada
          {!podeEditar && <StatusBadge>Somente leitura</StatusBadge>}
        </Legenda>
        <Text variant="muted">O operador só registra a entrada depois de preencher o que estiver ligado.</Text>
        <Linhas>
          {OPCOES.map(({ campo, rotulo, efeito }) => (
            <Linha key={campo} $checked={valores[campo]}>
              <form.AppField name={campo}>
                {(field) => <field.SwitchField label={rotulo} disabled={!podeEditar || salvando} aria-describedby={`configuracao-${campo}`} />}
              </form.AppField>
              <Efeito id={`configuracao-${campo}`}>{efeito}</Efeito>
            </Linha>
          ))}
        </Linhas>
      </Fieldset>

      <Fieldset>
        <Legenda>Serviços</Legenda>
        <Linhas>
          <Linha $checked={valores.servicos}>
            <form.AppField name={OPCAO_SERVICOS.campo}>
              {(field) => (
                <field.SwitchField label={OPCAO_SERVICOS.rotulo} disabled={!podeEditar || salvando} aria-describedby={`configuracao-${OPCAO_SERVICOS.campo}`} />
              )}
            </form.AppField>
            <Efeito id={`configuracao-${OPCAO_SERVICOS.campo}`}>{OPCAO_SERVICOS.efeito}</Efeito>
          </Linha>
        </Linhas>
      </Fieldset>

      <Fieldset>
        <Legenda>Recebimento</Legenda>
        <Linhas>
          <Linha $checked={valores.recebimentoDigital}>
            <form.AppField name={OPCAO_RECEBIMENTO_DIGITAL.campo}>
              {(field) => (
                <field.SwitchField
                  label={OPCAO_RECEBIMENTO_DIGITAL.rotulo}
                  disabled={!podeEditar || salvando}
                  aria-describedby={`configuracao-${OPCAO_RECEBIMENTO_DIGITAL.campo}`}
                />
              )}
            </form.AppField>
            <Efeito id={`configuracao-${OPCAO_RECEBIMENTO_DIGITAL.campo}`}>{OPCAO_RECEBIMENTO_DIGITAL.efeito}</Efeito>
          </Linha>
        </Linhas>
      </Fieldset>

      <Fieldset>
        <Legenda>Gorjeta</Legenda>
        <Linhas>
          <Linha $checked={valores.gorjetaDigital}>
            <form.AppField name={OPCAO_GORJETA_DIGITAL.campo}>
              {(field) => (
                <field.SwitchField
                  label={OPCAO_GORJETA_DIGITAL.rotulo}
                  disabled={!podeEditar || salvando}
                  aria-describedby={`configuracao-${OPCAO_GORJETA_DIGITAL.campo}`}
                />
              )}
            </form.AppField>
            <Efeito id={`configuracao-${OPCAO_GORJETA_DIGITAL.campo}`}>{OPCAO_GORJETA_DIGITAL.efeito}</Efeito>
          </Linha>
        </Linhas>
        {semContaConectada && (
          <InlineNotice variant="warning">Para o cliente pagar a gorjeta, conecte uma conta em Receber pagamento online.</InlineNotice>
        )}
      </Fieldset>

      {salvar.isError && <ErrorBanner role="alert">{salvar.error.message}</ErrorBanner>}

      {podeEditar && (
        <Rodape>
          <Button type="submit" disabled={!alterado || salvando}>
            {salvando ? "Salvando…" : "Salvar"}
          </Button>
          {alterado && !salvando && <Text variant="muted">Alterações não salvas</Text>}
        </Rodape>
      )}

      {initial.alteradoEm && <Auditoria>{`Última alteração em ${formatDateTime(initial.alteradoEm)}.`}</Auditoria>}

      {toast && <Toast message={toast.message} variant={toast.variant} onDismiss={dismissToast} />}
    </Cartao>
  );
}
