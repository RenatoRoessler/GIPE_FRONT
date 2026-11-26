"use client";

import { useEffect, useRef, useState } from "react";
import { formatDateTime, formatTime } from "@/components/caixa/format";
import { Button } from "@/components/ui/Button";
import { QrCode } from "@/components/ui/QrCode";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatBRL } from "@/lib/money";
import { minutosAteLimite, minutosEntre } from "./pagamentoPix";
import { Aviso, AcoesPago, Barra, CartaoSucesso, Cartao, CodigoTicket, Corpo, IconeSucesso, MarcadorPix, MensagemErro, Progresso, Recibo, Rotulo, TituloSelo, Trilho } from "./PagamentoPix.styles";

export interface PagamentoConfirmadoProps {
  token: string;
  placa: string;
  valor: number;
  // Até quando o valor cobre a permanência; `null` se o valor não sobe mais.
  cobreAte: string | null;
  pagoEm: string | null;
  idPix: string | null;
  // "Agora" do servidor, para o tempo restante.
  agoraServidorMs: number;
  onVerTicket: () => void;
  // Baixa o recibo do pagamento em PDF; sem esta função a ação não aparece.
  onBaixarRecibo?: () => Promise<void>;
}

export function PagamentoConfirmado({ token, placa, valor, cobreAte, pagoEm, idPix, agoraServidorMs, onVerTicket, onBaixarRecibo }: PagamentoConfirmadoProps) {
  const [baixando, setBaixando] = useState(false);
  const [erroPdf, setErroPdf] = useState(false);
  const titulo = useRef<HTMLHeadingElement>(null);
  const restante = minutosAteLimite(cobreAte, agoraServidorMs);
  // Sem a hora do pagamento, a janela total é o que restava ao abrir a tela.
  const [restanteInicial] = useState(restante);
  const total = Math.max(1, minutosEntre(pagoEm, cobreAte) ?? restanteInicial ?? 1);
  const limite = cobreAte ? formatTime(cobreAte) : null;
  const ultrapassou = restante === 0;
  const percentual = restante === null ? 0 : Math.min(100, Math.round((restante / total) * 100));

  useEffect(() => {
    titulo.current?.focus();
  }, []);

  // O PDF é gerado no aparelho; se falhar, o cliente pode tentar de novo.
  async function baixarRecibo() {
    if (!onBaixarRecibo) {
      return;
    }
    setBaixando(true);
    setErroPdf(false);
    try {
      await onBaixarRecibo();
    } catch {
      setErroPdf(true);
    } finally {
      setBaixando(false);
    }
  }

  return (
    <Corpo>
      <CartaoSucesso $centro aria-label="Pagamento confirmado">
        <IconeSucesso>
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </IconeSucesso>
        <h1 ref={titulo} tabIndex={-1}>
          {ultrapassou ? "Pago · passou do horário liberado" : "Pago · saída liberada"}
        </h1>
        {limite === null ? (
          <p>Você não tem mais nada a pagar na saída.</p>
        ) : ultrapassou ? (
          <p>
            O horário liberado era até <strong>{limite}</strong>. Na saída, só a diferença é cobrada.
          </p>
        ) : (
          <p>
            Saia até <strong>{limite}</strong> sem pagar mais nada.
          </p>
        )}
        {restante !== null && (
          <Progresso>
            <div className="topo">
              <span>Tempo restante</span>
              <span className="valor">{restante} min</span>
            </div>
            <Trilho role="progressbar" aria-label="Tempo restante" aria-valuemin={0} aria-valuemax={total} aria-valuenow={Math.min(restante, total)}>
              <Barra $percentual={percentual} $esgotada={ultrapassou} />
            </Trilho>
          </Progresso>
        )}
      </CartaoSucesso>

      <Cartao $centro aria-label="QR code de saída">
        <TituloSelo>
          <h2>Mostre na saída</h2>
          <StatusBadge tone="success">PAGO</StatusBadge>
        </TituloSelo>
        <QrCode value={token} label="QR code de saída do veículo, pago" size={168} destaque />
        <CodigoTicket>{token}</CodigoTicket>
      </Cartao>

      <Cartao aria-label="Recibo do pagamento">
        <Rotulo>Recibo</Rotulo>
        <Recibo>
          <div className="linha">
            <dt>Valor</dt>
            <dd>{formatBRL(valor)}</dd>
          </div>
          <div className="linha">
            <dt>Forma</dt>
            <dd>
              <MarcadorPix aria-hidden="true" />
              Pix
            </dd>
          </div>
          {pagoEm && (
            <div className="linha">
              <dt>Pago em</dt>
              <dd>{formatDateTime(pagoEm)}</dd>
            </div>
          )}
          <div className="linha">
            <dt>Placa</dt>
            <dd>{placa}</dd>
          </div>
          {idPix && (
            <>
              <div className="separador" role="presentation" />
              <div className="linha">
                <dt>ID Pix</dt>
                <dd className="id">{idPix}</dd>
              </div>
            </>
          )}
        </Recibo>
      </Cartao>

      {limite !== null && !ultrapassou && <Aviso role="note">Passou das {limite}? Sem problema: na saída você paga só a diferença.</Aviso>}

      {erroPdf && <MensagemErro role="alert">Não foi possível gerar o recibo. Tente novamente.</MensagemErro>}
      <AcoesPago>
        {onBaixarRecibo && (
          <Button type="button" variant="secondary" onClick={() => void baixarRecibo()} disabled={baixando}>
            {baixando ? "Gerando..." : "Baixar recibo"}
          </Button>
        )}
        <Button type="button" variant="secondary" onClick={onVerTicket}>
          Ver ticket
        </Button>
      </AcoesPago>
    </Corpo>
  );
}
