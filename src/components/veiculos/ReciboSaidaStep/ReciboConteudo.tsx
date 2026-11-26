"use client";

import { formatDateTime } from "@/components/caixa/format";
import { formatMinutos } from "@/components/precos/format";
import { formatBRL } from "@/lib/money";
import { getCategoriaVeiculoLabel, getFormaAntecipadaLabel, getFormaPagamentoLabel, type PagoAntecipado } from "../saida";
import { QrRecibo } from "../QrRecibo";
import { Divider, Receipt, ReceiptHeader, ReceiptPlaca, Rows } from "../Recibo.styles";
import { Total } from "./ReciboSaidaStep.styles";

export type ReciboData = {
  empresaNome?: string;
  empresaCnpj?: string;
  emitidoEm: string;
  placa: string;
  modelo: string | null;
  cor: string | null;
  categoria: number;
  codigoTicket: number | string;
  tabela: string | null;
  dataHoraEntrada: string;
  dataHoraSaida: string;
  minutosPermanencia: number;
  // Vazia quando a saída não tem cobrança (valor R$ 0,00).
  formaPagamento: number | null | undefined;
  valor: number;
  // Só em dinheiro.
  recebido: number | null;
  troco: number | null;
  // Saída sem cobrança: não há forma de pagamento, valor recebido nem troco. O nome do cliente não vai no recibo.
  mensalista?: boolean;
  // Página pública do recibo; sem o código do recibo vem vazio e o QR não aparece.
  link?: string | null;
  // Parte paga antes da saída (ex.: Pix pelo comprovante). Sem ela o recibo é o de sempre. Com ela, `valor` é o pago na saída.
  antecipado?: PagoAntecipado | null;
  // Devido na saída antes de descontar o antecipado; só quando a conta fecha com o valor cobrado.
  totalPermanencia?: number | null;
};

export function ReciboConteudo({ data }: { data: ReciboData }) {
  const veiculo = [data.modelo, data.cor].filter(Boolean).join(" · ");

  return (
    <Receipt aria-label="Recibo de pagamento">
      <ReceiptHeader>
        {data.empresaNome && <h3>{data.empresaNome}</h3>}
        {data.empresaCnpj && <p>CNPJ {data.empresaCnpj}</p>}
        <p>Recibo de pagamento — Estacionamento</p>
        <p>Emitido em {formatDateTime(data.emitidoEm)}</p>
      </ReceiptHeader>
      <Divider />
      <ReceiptPlaca>{data.placa}</ReceiptPlaca>
      <Rows>
        {veiculo && (
          <>
            <dt>Veículo</dt>
            <dd>{veiculo}</dd>
          </>
        )}
        <dt>Categoria</dt>
        <dd>{getCategoriaVeiculoLabel(data.categoria)}</dd>
        {data.mensalista && (
          <>
            <dt>Tipo</dt>
            <dd>Mensalista</dd>
          </>
        )}
        <dt>Ticket</dt>
        <dd>{data.codigoTicket}</dd>
        <dt>Entrada</dt>
        <dd>{formatDateTime(data.dataHoraEntrada)}</dd>
        <dt>Saída</dt>
        <dd>{formatDateTime(data.dataHoraSaida)}</dd>
        <dt>Permanência</dt>
        <dd>{formatMinutos(data.minutosPermanencia)}</dd>
        {data.tabela && (
          <>
            <dt>Tabela</dt>
            <dd>{data.tabela}</dd>
          </>
        )}
      </Rows>
      <Divider />
      {!data.mensalista && (
        <>
          <Rows>
            {data.antecipado && (
              <>
                {data.totalPermanencia != null && (
                  <>
                    <dt>Total da permanência</dt>
                    <dd>{formatBRL(data.totalPermanencia)}</dd>
                  </>
                )}
                <dt>Pago antecipadamente</dt>
                <dd>{formatBRL(data.antecipado.valor)}</dd>
                <dt>Forma antecipada</dt>
                <dd>
                  {getFormaAntecipadaLabel(data.antecipado.forma)}
                  {data.antecipado.dataHora && ` · ${formatDateTime(data.antecipado.dataHora)}`}
                </dd>
              </>
            )}
            <dt>{data.antecipado ? "Pagamento na saída" : "Pagamento"}</dt>
            <dd>{data.formaPagamento == null ? "Sem cobrança" : getFormaPagamentoLabel(data.formaPagamento)}</dd>
            {data.recebido !== null && data.formaPagamento != null && (
              <>
                <dt>Valor recebido</dt>
                <dd>{formatBRL(data.recebido)}</dd>
                <dt>Troco</dt>
                <dd>{formatBRL(data.troco ?? 0)}</dd>
              </>
            )}
          </Rows>
          <Divider />
        </>
      )}
      <Total>
        {data.mensalista ? "Valor" : data.antecipado ? "Pago na saída" : "Total pago"}
        <strong>{data.mensalista ? "Sem cobrança" : formatBRL(data.valor)}</strong>
      </Total>
      <QrRecibo link={data.link} />
    </Receipt>
  );
}
