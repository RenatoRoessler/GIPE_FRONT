"use client";

import { useId, useState } from "react";
import { Button, type ButtonProps } from "@/components/ui/Button";
import { CampoValor } from "@/components/ui/CampoValor";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";
import type { Turno } from "@/types/caixa";
import { Blocos, Contexto, Faixa, FaixaValor, LinhaTotal, Rodape, TotalEmCaixa, TotalTurno, Totais } from "./ConferenciaTurno.styles";
import { Diferenca } from "./Diferenca";
import { diferencaDoCampo, esperadosConferencia, totaisConferencia, valorOuZero, type TipoConferencia } from "./conferenciaAgrupada";
import { formatMoeda, formatTime } from "./format";
import { useConferencia, type ConferenciaPayload } from "./useConferencia";

const LIMITE_OBSERVACAO = 200;

export interface ConferenciaTurnoProps {
  tipo: TipoConferencia;
  titulo: string;
  // Texto que antecede o nome de quem opera o turno na linha de contexto (ex.: "Recebendo de").
  contextoPrefixo: string;
  turno: Turno;
  rotuloConfirmar: string;
  rotuloEnviando: string;
  variantConfirmar?: ButtonProps["variant"];
  pending: boolean;
  // Mensagem de erro da API (mostrada no topo; o formulário continua editável).
  error?: string;
  onConfirmar: (payload: ConferenciaPayload) => void;
  onClose: () => void;
}

function Esperado({ valor, digitado }: { valor: number; digitado: string }) {
  const diferenca = diferencaDoCampo(digitado, valor);
  return (
    <Faixa>
      <span>Esperado pelo sistema</span>
      <FaixaValor>
        {formatMoeda(valor)}
        {diferenca !== null && diferenca !== 0 && <Diferenca value={diferenca} />}
      </FaixaValor>
    </Faixa>
  );
}

// Conferência de turno (assumir turno e fechar caixa): fundo, dinheiro e maquininha, cada um com o esperado pelo sistema, e os totais.
export function ConferenciaTurno({
  tipo,
  titulo,
  contextoPrefixo,
  turno,
  rotuloConfirmar,
  rotuloEnviando,
  variantConfirmar,
  pending,
  error,
  onConfirmar,
  onClose,
}: ConferenciaTurnoProps) {
  const formId = useId();
  const { values, errors, setField, validate } = useConferencia(turno, tipo);
  const esperados = esperadosConferencia(turno);
  // Hora em que a conferência foi aberta; é só informativa.
  const [agora] = useState(() => new Date().toTimeString().slice(0, 5));
  const { totalTurno, totalEmCaixa } = totaisConferencia({
    fundo: valorOuZero(values.fundoCaixa),
    dinheiro: valorOuZero(values.dinheiro),
    maquininha: valorOuZero(values.maquininha),
  });
  const preenchido = Boolean(values.fundoCaixa || values.dinheiro || values.maquininha || values.observacao);

  function handleSubmit() {
    const payload = validate();
    if (payload) {
      onConfirmar(payload);
    }
  }

  return (
    <Modal
      open
      title={titulo}
      onClose={onClose}
      closeOnBackdrop={!pending && !preenchido}
      footer={
        <Rodape>
          <Totais role="status" aria-atomic="true">
            <LinhaTotal>
              <span>Total do turno</span>
              <TotalTurno>{formatMoeda(totalTurno)}</TotalTurno>
            </LinhaTotal>
            <LinhaTotal>
              <span>Total em caixa (com fundo)</span>
              <TotalEmCaixa>{formatMoeda(totalEmCaixa)}</TotalEmCaixa>
            </LinhaTotal>
          </Totais>
          <Button type="submit" form={formId} variant={variantConfirmar} disabled={pending}>
            {pending ? rotuloEnviando : rotuloConfirmar}
          </Button>
        </Rodape>
      }
    >
      <Contexto>
        {contextoPrefixo} {turno.usuario} · {formatTime(turno.dataHoraInicio)} → {agora}
      </Contexto>
      {error && <ErrorBanner role="alert">{error}</ErrorBanner>}
      <form
        id={formId}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          handleSubmit();
        }}
      >
        <Blocos>
          <CampoValor
            label="Fundo de caixa"
            value={values.fundoCaixa}
            onChange={(valor) => setField("fundoCaixa", valor)}
            error={errors.fundoCaixa}
            disabled={pending}
            data-autofocus
            esperado={<Esperado valor={esperados.fundo} digitado={values.fundoCaixa} />}
          />
          <CampoValor
            label="Dinheiro recebido"
            value={values.dinheiro}
            onChange={(valor) => setField("dinheiro", valor)}
            error={errors.dinheiro}
            disabled={pending}
            esperado={<Esperado valor={esperados.dinheiro} digitado={values.dinheiro} />}
          />
          <CampoValor
            label="Recebido maquininha (PIX + Cartão)"
            value={values.maquininha}
            onChange={(valor) => setField("maquininha", valor)}
            error={errors.maquininha}
            disabled={pending}
            esperado={<Esperado valor={esperados.maquininha} digitado={values.maquininha} />}
          />
          <Textarea
            label="Observação (opcional)"
            rows={2}
            limite={LIMITE_OBSERVACAO}
            value={values.observacao}
            onChange={(event) => setField("observacao", event.target.value.slice(0, LIMITE_OBSERVACAO))}
            disabled={pending}
            placeholder="Algo a registrar sobre o caixa recebido"
          />
        </Blocos>
      </form>
    </Modal>
  );
}
