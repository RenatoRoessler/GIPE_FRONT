"use client";

import { useState } from "react";
import { formatDateTime, formatTime } from "@/components/caixa/format";
import { Logo } from "@/components/ui/Logo";
import { formatCentavos } from "@/components/servicos/format";
import { dividirValor } from "@/components/servicos/resumo";
import { PlateDisplay } from "@/components/ui/PlateDisplay";
import { QrCode } from "@/components/ui/QrCode";
import { formatBRL } from "@/lib/money";
import { formatPhone } from "@/lib/phone";
import type { ComprovanteCliente } from "@/types/veiculo";
import { formatPermanencia } from "./format";
import { PagamentoPixCard } from "./PagamentoPixCard";
import { SeloPago } from "./PagamentoPix.styles";
import { baixarReciboPdf } from "./reciboPdf";
import { ServicosDoComprovante } from "./ServicosDoComprovante";
import { type PagamentoPix } from "./usePagamentoPix";
import { ActionButton, ActionError, ActionLink, Actions, Card, Company, Composicao, Elapsed, ExitCard, Eyebrow, Facts, Footnote, Muted, Status, StatusRow, Top } from "./ComprovantePublico.styles";

import { ActionIcon, mapsUrl, Page } from "./ComprovanteBase";

// Comprovante do cliente: valor, tempo de permanência, ações (recibo, rota) e pagamento Pix.
export function Ticket({ comprovante, pagamento, pago }: { comprovante: ComprovanteCliente; pagamento: PagamentoPix; pago: boolean }) {
  const digital = comprovante.pagamentoDigital;
  const veiculo = [comprovante.modelo, comprovante.cor].filter(Boolean).join(" · ");
  const telefoneDigits = comprovante.telefone?.replace(/\D/g, "") ?? "";
  // Só com serviços o valor se divide em estadia e serviços; sem eles (ou sem o campo na resposta) nada muda.
  const servicos = comprovante.servicos ?? [];
  const somaDosServicos = servicos.reduce((soma, servico) => soma + servico.valorCentavos, 0);
  const divisao = servicos.length > 0 ? dividirValor(comprovante.valorAtual, somaDosServicos) : null;
  const [baixando, setBaixando] = useState(false);
  const [erroPdf, setErroPdf] = useState(false);

  // O PDF é gerado no aparelho (sem chamada extra à API); o QR dele aponta para esta mesma página.
  async function baixarPdf() {
    setBaixando(true);
    setErroPdf(false);
    try {
      await baixarReciboPdf(comprovante, window.location.href);
    } catch {
      setErroPdf(true);
    } finally {
      setBaixando(false);
    }
  }

  return (
    <Page>
      <Top>
        <Logo align="start" size={28} animated />
        <Eyebrow>Comprovante de entrada</Eyebrow>
        <Company>{comprovante.razaoSocial}</Company>
        {comprovante.endereco && <p>{comprovante.endereco}</p>}
        {telefoneDigits && <p>{formatPhone(telefoneDigits)}</p>}
      </Top>
      <Card aria-label="Dados da entrada">
        <StatusRow>
          <Status>Veículo no pátio</Status>
          <Muted>Ticket Nº {comprovante.sequencial}</Muted>
        </StatusRow>
        <Elapsed>
          <span className="label">Tempo de permanência</span>
          <span className="time">{formatPermanencia(comprovante.minutosPermanencia)}</span>
          <span className="value">
            Valor até agora: <strong>{formatBRL(comprovante.valorAtual)}</strong>
          </span>
        </Elapsed>
        {comprovante.proximaFaixa && (
          <Muted>
            Próxima faixa às {formatTime(comprovante.proximaFaixa.dataHora)}: <strong>{formatBRL(comprovante.proximaFaixa.valor)}</strong>
          </Muted>
        )}
        {divisao && (
          <Composicao aria-label="Composição do valor">
            <div>
              <dt>Estadia</dt>
              <dd>{formatCentavos(divisao.estadiaCentavos)}</dd>
            </div>
            <div>
              <dt>Serviços ({servicos.length})</dt>
              <dd>{formatCentavos(divisao.servicosCentavos)}</dd>
            </div>
          </Composicao>
        )}
        <Facts>
          <div>
            <dt>Placa</dt>
            <dd>
              <PlateDisplay value={comprovante.placa} size="sm" />
            </dd>
          </div>
          <div>
            <dt>Entrada</dt>
            <dd>{formatDateTime(comprovante.dataHoraEntrada)}</dd>
          </div>
          <div>
            <dt>Veículo</dt>
            <dd>{veiculo || "—"}</dd>
          </div>
          <div>
            <dt>Categoria</dt>
            <dd>{comprovante.categoriaDescricao || "—"}</dd>
          </div>
        </Facts>
      </Card>
      {pago ? (
        <SeloPago role="status">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
          <span>
            <strong>Pago por Pix.</strong>
            {digital?.cobreAte ? ` Saída liberada até ${formatTime(digital.cobreAte)}.` : " Saída liberada."}
          </span>
        </SeloPago>
      ) : (
        digital?.disponivel && (
          <PagamentoPixCard
            valor={pagamento.pedido?.valor ?? digital.valor ?? comprovante.valorAtual}
            cobreAte={pagamento.pedido ? pagamento.pedido.cobreAte : digital.cobreAte}
            gerando={pagamento.gerando}
            erro={pagamento.erro}
            onPagar={pagamento.gerarPix}
          />
        )
      )}
      <ServicosDoComprovante servicos={comprovante.servicos} />
      <Actions>
        <ActionButton type="button" onClick={() => void baixarPdf()} disabled={baixando}>
          <ActionIcon>
            <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
          </ActionIcon>
          {baixando ? "Gerando..." : "Baixar PDF"}
        </ActionButton>
        {comprovante.endereco && (
          <ActionLink href={mapsUrl(comprovante.endereco)} target="_blank" rel="noopener noreferrer">
            <ActionIcon>
              <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
              <circle cx="12" cy="10" r="2.5" />
            </ActionIcon>
            Como chegar
          </ActionLink>
        )}
        {telefoneDigits && (
          <ActionLink href={`tel:${telefoneDigits}`} aria-label="Ligar para o estacionamento">
            <ActionIcon>
              <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />
            </ActionIcon>
            Ligar
          </ActionLink>
        )}
        {erroPdf && <ActionError role="alert">Não foi possível gerar o PDF. Tente novamente.</ActionError>}
      </Actions>
      <ExitCard aria-label="QR code de saída">
        <h2>Saída do veículo</h2>
        <p>Apresente este QR code ao operador na saída.</p>
        <QrCode value={comprovante.token} label="QR code de saída do veículo" size={180} />
        <span className="code">{comprovante.token}</span>
      </ExitCard>
      <Footnote>Valor calculado em {formatDateTime(comprovante.dataHoraConsulta)}</Footnote>
    </Page>
  );
}
