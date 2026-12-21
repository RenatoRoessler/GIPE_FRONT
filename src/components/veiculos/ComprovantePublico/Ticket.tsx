"use client";

import { useState } from "react";
import { formatTime } from "@/components/caixa/format";
import { formatCentavos } from "@/components/servicos/format";
import { dividirValor } from "@/components/servicos/resumo";
import { Logo } from "@/components/ui/Logo";
import { QrCode } from "@/components/ui/QrCode";
import { formatCNPJ } from "@/lib/cnpj";
import { parseApiDate } from "@/lib/date";
import { formatBRL } from "@/lib/money";
import { formatPhone } from "@/lib/phone";
import type { ComprovanteCliente } from "@/types/veiculo";
import { formatPermanenciaCurta, rotuloDaEntrada } from "./format";
import { minutosAteLimite } from "./pagamentoPix";
import { baixarReciboPdf } from "./reciboPdf";
import { baixarReciboPixPdf } from "./reciboPixPdf";
import { ServicosDoComprovante } from "./ServicosDoComprovante";
import { type PagamentoPix } from "./usePagamentoPix";
import { ActionButton, ActionError, ActionLink, Actions } from "./ComprovantePublico.styles";
import { ActionIcon, mapsUrl, Page } from "./ComprovanteBase";
import {
  Apoio,
  AvisoAmarelo,
  BotaoPagar,
  Cartao,
  CartaoCentro,
  Chamada,
  Codigo,
  Conta,
  Corpo,
  Destaque,
  Discreto,
  Divisoria,
  Empresa,
  Instrucao,
  Linha,
  LinhaStatus,
  Placa,
  QrBloco,
  Rodape,
  Rotulo,
  Status,
  Texto,
  TituloCartao,
  Valor,
  Veiculo,
} from "./TicketCliente.styles";

export interface TicketProps {
  comprovante: ComprovanteCliente;
  pagamento: PagamentoPix;
  pago: boolean;
  // "Agora" do servidor (relógio do aparelho corrigido), para a contagem do prazo e o "Hoje".
  agoraServidorMs: number;
}

// Placa no formato do chip: "MUR-6514" (as três letras, hífen, o resto).
function placaDoChip(placa: string): string {
  const limpa = placa.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  return limpa.length > 3 ? `${limpa.slice(0, 3)}-${limpa.slice(3)}` : limpa;
}

// Ticket do cliente, em três situações: ainda não pagou, pagou e está no prazo, pagou e passou do prazo.
export function Ticket({ comprovante, pagamento, pago, agoraServidorMs }: TicketProps) {
  const digital = comprovante.pagamentoDigital;
  const telefoneDigits = comprovante.telefone?.replace(/\D/g, "") ?? "";
  const veiculo = [comprovante.modelo, comprovante.cor].filter(Boolean).join(" ");
  // Só com serviços o valor se divide em estadia e serviços; sem eles (ou sem o campo na resposta) nada muda.
  const servicos = comprovante.servicos ?? [];
  const somaDosServicos = servicos.reduce((soma, servico) => soma + servico.valorCentavos, 0);
  const divisao = servicos.length > 0 ? dividirValor(comprovante.valorAtual, somaDosServicos) : null;
  const [baixando, setBaixando] = useState(false);
  const [erroPdf, setErroPdf] = useState(false);

  const valorPago = digital?.valor ?? comprovante.valorAtual;
  const cobreAte = pagamento.pedido ? pagamento.pedido.cobreAte : digital?.cobreAte;
  const limite = typeof cobreAte === "string" ? formatTime(cobreAte) : null;
  const restante = pago ? minutosAteLimite(digital?.cobreAte, agoraServidorMs) : null;
  const passouDoPrazo = pago && restante === 0;
  const falta = Math.max(0, comprovante.valorAtual - valorPago);

  const faixa = comprovante.proximaFaixa;
  const faixaEmMs = parseApiDate(faixa?.dataHora)?.getTime();
  const minutosAteFaixa = faixaEmMs === undefined ? null : Math.max(0, Math.ceil((faixaEmMs - agoraServidorMs) / 60_000));
  const diferencaPrevista = faixa ? faixa.valor - valorPago : null;
  // Antes do Pix existir não há "cobre até"; o valor vale até o minuto anterior à próxima faixa.
  const limiteEstimado = faixaEmMs === undefined ? null : formatTime(new Date(faixaEmMs - 60_000).toISOString());

  // O PDF é gerado no aparelho (sem chamada extra à API); o QR dele aponta para esta mesma página. Depois de
  // pago, o PDF é o recibo do Pix.
  async function baixarPdf() {
    setBaixando(true);
    setErroPdf(false);
    try {
      if (pago) {
        await baixarReciboPixPdf(comprovante, {
          valor: valorPago,
          cobreAte: digital?.cobreAte ?? null,
          pagoEm: digital?.pagoEm ?? null,
          idPix: digital?.idPix ?? null,
        });
      } else {
        await baixarReciboPdf(comprovante, window.location.href);
      }
    } catch {
      setErroPdf(true);
    } finally {
      setBaixando(false);
    }
  }

  const qrDeSaida = (
    <QrBloco>
      <QrCode value={comprovante.token} label="QR code de saída do veículo" size={200} />
      <Codigo>{comprovante.token}</Codigo>
    </QrBloco>
  );

  return (
    <Page giz>
      <Corpo>
        <Empresa>
          <h1>{comprovante.razaoSocial}</h1>
          {comprovante.endereco && <p>{comprovante.endereco}</p>}
          {comprovante.cnpj && <p>CNPJ {formatCNPJ(comprovante.cnpj)}</p>}
          {telefoneDigits && <p>Contato: {formatPhone(telefoneDigits)}</p>}
        </Empresa>

        <Cartao aria-label="Dados da entrada">
          <LinhaStatus>
            {!pago ? (
              <Status $tom="success">Veículo no pátio</Status>
            ) : passouDoPrazo ? (
              <Status $tom="danger">Prazo terminou às {limite ?? formatTime(digital?.cobreAte ?? null)}</Status>
            ) : (
              <Status $tom="success">Pago</Status>
            )}
            <Discreto>Ticket Nº {comprovante.sequencial}</Discreto>
          </LinhaStatus>

          {!pago && (
            <>
              <Valor>
                <span className="rotulo">Valor até agora</span>
                <Destaque $cor="primary">{formatBRL(comprovante.valorAtual)}</Destaque>
                <span>{formatPermanenciaCurta(comprovante.minutosPermanencia)} no pátio</span>
              </Valor>
              {faixa && minutosAteFaixa !== null && (
                <AvisoAmarelo>
                  <strong>Faltam {minutosAteFaixa} min para mudar o valor</strong>
                  <span>
                    A partir das {formatTime(faixa.dataHora)}: {formatBRL(faixa.valor)}
                  </span>
                </AvisoAmarelo>
              )}
              {divisao && (
                <Conta aria-label="Composição do valor">
                  <Linha>
                    <dt>Estadia</dt>
                    <dd>{formatCentavos(divisao.estadiaCentavos)}</dd>
                  </Linha>
                  <Linha>
                    <dt>Serviços ({servicos.length})</dt>
                    <dd>{formatCentavos(divisao.servicosCentavos)}</dd>
                  </Linha>
                </Conta>
              )}
              {digital?.disponivel &&
                (pagamento.erro === "indisponivel" ? (
                  <AvisoAmarelo role="status">
                    <span>Pix indisponível no momento. Você pode pagar na saída.</span>
                  </AvisoAmarelo>
                ) : (
                  <>
                    <BotaoPagar type="button" onClick={pagamento.gerarPix} disabled={pagamento.gerando}>
                      {pagamento.gerando ? "Gerando Pix..." : `Pagar ${formatBRL(pagamento.pedido?.valor ?? valorPago)} com Pix`}
                    </BotaoPagar>
                    {pagamento.erro === "falha" && <ActionError role="alert">Não foi possível gerar o Pix. Tente novamente.</ActionError>}
                    <Texto>
                      {limite ? (
                        <>
                          Este valor cobre sua permanência até as <strong>{limite}</strong>. Se sair depois, você paga a diferença na saída.
                        </>
                      ) : cobreAte === null ? (
                        limiteEstimado ? (
                          <>
                            Este valor cobre sua permanência até as <strong>{limiteEstimado}</strong>. Se sair depois, você paga a diferença na saída.
                          </>
                        ) : (
                          "Este valor cobre sua permanência até agora. Se o valor mudar até a saída, você paga a diferença."
                        )
                      ) : (
                        "Este valor cobre sua permanência no tempo pago. Se sair depois, você paga a diferença na saída."
                      )}
                    </Texto>
                  </>
                ))}
            </>
          )}

          {pago && !passouDoPrazo && (
            <>
              <div>
                {limite !== null || digital?.cobreAte ? (
                  <>
                    <Rotulo>Saia até</Rotulo>
                    <Destaque $cor="success">{formatTime(digital?.cobreAte ?? null)}</Destaque>
                    {restante !== null && <Chamada>Faltam {restante} min</Chamada>}
                  </>
                ) : (
                  <>
                    <Rotulo>Saída liberada</Rotulo>
                    <Chamada>Você não tem mais nada a pagar na saída.</Chamada>
                  </>
                )}
              </div>
              <Divisoria>
                <Instrucao>Mostre este QR code ao operador na saída.</Instrucao>
                {qrDeSaida}
              </Divisoria>
              {digital?.cobreAte && (
                <AvisoAmarelo>
                  <strong>Se passar das {formatTime(digital.cobreAte)}</strong>
                  <span>{diferencaPrevista !== null && diferencaPrevista > 0 ? `A diferença será de ${formatBRL(diferencaPrevista)}.` : "Na saída, só a diferença é cobrada."}</span>
                </AvisoAmarelo>
              )}
            </>
          )}

          {passouDoPrazo && (
            <>
              <div>
                <Rotulo>Falta pagar</Rotulo>
                <Destaque>{formatBRL(falta)}</Destaque>
                <Apoio>{formatPermanenciaCurta(comprovante.minutosPermanencia)} no pátio</Apoio>
              </div>
              <Conta aria-label="Conta do ticket">
                <Linha>
                  <dt>Total agora</dt>
                  <dd>{formatBRL(comprovante.valorAtual)}</dd>
                </Linha>
                <Linha $tom="success">
                  <dt>Já pago no Pix</dt>
                  <dd>− {formatBRL(valorPago)}</dd>
                </Linha>
                <Linha className="total">
                  <dt>
                    <strong>Falta pagar</strong>
                  </dt>
                  <dd>{formatBRL(falta)}</dd>
                </Linha>
              </Conta>
              {digital?.disponivel && falta > 0 && (
                <>
                  <BotaoPagar type="button" onClick={pagamento.gerarPix} disabled={pagamento.gerando}>
                    {pagamento.gerando ? "Gerando Pix..." : `Pagar diferença de ${formatBRL(falta)}`}
                  </BotaoPagar>
                  {pagamento.erro && (
                    <ActionError role="alert">
                      {pagamento.erro === "indisponivel" ? "Pix indisponível no momento. Você pode pagar na saída." : "Não foi possível gerar o Pix. Tente novamente."}
                    </ActionError>
                  )}
                  <Texto>Seu primeiro pagamento já foi descontado. Pague só a diferença para cobrir o tempo adicional.</Texto>
                </>
              )}
            </>
          )}
        </Cartao>

        {pago && !passouDoPrazo && digital && (
          <Cartao aria-label="Pagamento">
            <TituloCartao>Pagamento</TituloCartao>
            <Linha>
              <span>{digital.pagoEm ? `Pix, ${rotuloDaEntrada(digital.pagoEm, agoraServidorMs, "hoje às")}` : "Pix"}</span>
              <span className="valor">{formatBRL(valorPago)}</span>
            </Linha>
          </Cartao>
        )}

        {(!pago || passouDoPrazo) && (
          <CartaoCentro aria-label="QR code de saída">
            <h2>QR code de saída</h2>
            <p>Mostre ao operador na hora de sair.</p>
            {qrDeSaida}
          </CartaoCentro>
        )}

        <Cartao aria-label="Veículo">
          <Veiculo>
            <Placa>{placaDoChip(comprovante.placa)}</Placa>
            <div>
              <p className="nome">{veiculo || "—"}</p>
              <p className="detalhe">{comprovante.categoriaDescricao || "—"}</p>
            </div>
          </Veiculo>
          <Divisoria>
            <Linha>
              <span>Entrada</span>
              <span className="valor">{rotuloDaEntrada(comprovante.dataHoraEntrada, agoraServidorMs)}</span>
            </Linha>
          </Divisoria>
        </Cartao>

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

        <Rodape>
          {(!pago || passouDoPrazo) && <span>Última atualização {formatTime(comprovante.dataHoraConsulta)}</span>}
          <span className="marca">
            Ticket digital por <Logo size={24} />
          </span>
        </Rodape>
      </Corpo>
    </Page>
  );
}
