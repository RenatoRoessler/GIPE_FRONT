"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { Input } from "@/components/ui/Input";
import { QrCode } from "@/components/ui/QrCode";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { consultarPix, gerarPix } from "@/lib/api/services/areaMensalista";
import { formatBRL } from "@/lib/money";
import { STATUS_PIX, type Cobranca } from "@/types/areaMensalista";
import { BotaoLink, Cartao, Centro, Estreito, Grade, Legenda, Linha, Secao, TextoLink, Valor } from "./Area.styles";
import { Carregando, Consulta, Falha, ListaDados, TituloTela } from "./comum";
import { rotaPix } from "./contratos";
import { dataCompleta, diaMes, hora, tomDaSituacao } from "./format";
import { useCobrancas, useContrato } from "./queries";

export const INTERVALO_PIX_MS = 4_000;

function CartaoCobranca({ cobranca: c }: { cobranca: Cobranca }) {
  return (
    <Cartao>
      <Linha>
        <strong>{c.tipoMensal}</strong>
        <StatusBadge tone={tomDaSituacao(c.situacao)}>{c.situacaoTexto || c.situacao}</StatusBadge>
      </Linha>
      <Legenda>{c.estacionamento}</Legenda>
      <Linha>
        <span>Vencimento {diaMes(c.vencimento)}</span>
        <strong>{formatBRL(c.valor)}</strong>
      </Linha>
      {c.pagamentoDigitalDisponivel ? (
        <BotaoLink href={rotaPix(c.mensalistaId)}>Pagar com PIX</BotaoLink>
      ) : (
        <Legenda>
          {c.pagamentoAbreEm ? `O pagamento pelo app abre em ${diaMes(c.pagamentoAbreEm)}.` : "Faça o pagamento no estacionamento."}
        </Legenda>
      )}
    </Cartao>
  );
}

export function PagamentosTela() {
  const cobrancas = useCobrancas();
  return (
    <>
      <TituloTela>Pagamentos</TituloTela>
      <Legenda>Todos os seus contratos</Legenda>
      <Consulta query={cobrancas}>
        {({ emAberto, historico }) => (
          <>
            <section aria-label="Em aberto">
              <Secao>Em aberto</Secao>
              {emAberto.length === 0 && <Legenda>Nada em aberto.</Legenda>}
              <Grade>
                {emAberto.map((c) => (
                  <CartaoCobranca key={c.mensalistaId} cobranca={c} />
                ))}
              </Grade>
            </section>
            <section aria-label="Histórico">
              <Secao>Histórico</Secao>
              {historico.length === 0 ? (
                <Legenda>Nenhuma cobrança anterior.</Legenda>
              ) : (
                <Cartao>
                  {historico.map((c, indice) => (
                    <Linha key={`${c.mensalistaId}-${c.vencimento}-${indice}`}>
                      <div>
                        <span>
                          {dataCompleta(c.vencimento)} · {c.tipoMensal}
                        </span>
                        <Legenda>{[c.formaPagamento, formatBRL(c.valor)].filter(Boolean).join(" · ")}</Legenda>
                      </div>
                      <StatusBadge>{c.situacaoTexto || c.situacao}</StatusBadge>
                    </Linha>
                  ))}
                </Cartao>
              )}
            </section>
          </>
        )}
      </Consulta>
    </>
  );
}

function Pix({ id }: { id: number }) {
  const queryClient = useQueryClient();
  const contrato = useContrato(id);
  const [copia, setCopia] = useState<"copiado" | "falhou" | null>(null);
  // Com o PIX válido o back devolve o mesmo; sem cache (gcTime 0), o copia e cola não fica guardado.
  const pix = useQuery({
    queryKey: ["mensalista", "pix", id],
    queryFn: () => gerarPix(id),
    gcTime: 0,
    staleTime: Infinity,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const situacao = useQuery({
    queryKey: ["mensalista", "pix-situacao", pix.data?.id],
    queryFn: () => consultarPix(pix.data!.id),
    enabled: Boolean(pix.data?.id),
    refetchInterval: (query) => {
      const s = query.state.data;
      return s && (s.pago || s.expirado || s.status !== STATUS_PIX.Pendente) ? false : INTERVALO_PIX_MS;
    },
  });

  const status = situacao.data?.status;
  const depoisDaBaixa = status === STATUS_PIX.PagoDepoisDaBaixa;
  const pago = !depoisDaBaixa && Boolean(situacao.data?.pago || status === STATUS_PIX.Pago);

  useEffect(() => {
    if (!pago && !depoisDaBaixa) return;
    for (const chave of ["contrato", "contratos", "cobrancas", "patio"]) {
      void queryClient.invalidateQueries({ queryKey: ["mensalista", chave] });
    }
  }, [pago, depoisDaBaixa, queryClient]);

  function gerarOutro() {
    setCopia(null);
    void pix.refetch();
  }

  async function copiar(codigo: string) {
    try {
      await navigator.clipboard.writeText(codigo);
      setCopia("copiado");
    } catch {
      setCopia("falhou");
    }
  }

  const voltar = <TextoLink href="/mensalista/pagamentos">‹ Voltar</TextoLink>;

  if (pix.isError) {
    const indisponivel = pix.error.kind === "validation" || pix.error.kind === "forbidden";
    return (
      <>
        {voltar}
        <TituloTela>Pagar mensalidade</TituloTela>
        {indisponivel ? <ErrorBanner role="alert">{pix.error.message}</ErrorBanner> : <Falha mensagem={pix.error.message} onTentar={gerarOutro} />}
      </>
    );
  }
  if (!pix.data || pix.isFetching) {
    return (
      <>
        {voltar}
        <TituloTela>Gerando PIX</TituloTela>
        <Carregando />
      </>
    );
  }
  if (pago) {
    return (
      <>
        <TituloTela>Mensalidade paga</TituloTela>
        <Cartao role="status">
          <ListaDados
            itens={[
              ["Valor", formatBRL(pix.data.valor)],
              ["Forma", "PIX pelo app"],
              ["Próximo vencimento", contrato.isFetching ? "…" : dataCompleta(contrato.data?.proximoVencimento ?? null)],
            ]}
          />
        </Cartao>
        <Legenda $centro>Enviamos o comprovante para o seu e-mail.</Legenda>
        <BotaoLink href="/mensalista">Voltar ao início</BotaoLink>
      </>
    );
  }
  if (depoisDaBaixa || status === STATUS_PIX.Cancelado || situacao.data?.expirado) {
    const titulo = depoisDaBaixa ? "Pagamento em duplicidade" : status === STATUS_PIX.Cancelado ? "PIX cancelado" : "PIX expirado";
    return (
      <>
        {voltar}
        <TituloTela>{titulo}</TituloTela>
        <Legenda role="status">
          {depoisDaBaixa
            ? "Esta mensalidade já tinha sido baixada no estacionamento. O estacionamento fará a devolução do PIX."
            : "Nenhum valor foi recebido por este código."}
        </Legenda>
        {!depoisDaBaixa && (
          <Button type="button" onClick={gerarOutro}>
            Gerar outro PIX
          </Button>
        )}
      </>
    );
  }

  const { copiaCola, valor, expiracao } = pix.data;
  return (
    <>
      {voltar}
      <TituloTela>Pagar mensalidade</TituloTela>
      {contrato.data && (
        <Legenda>
          {contrato.data.tipoMensal} · {contrato.data.estacionamento}
        </Legenda>
      )}
      <Centro>
        <Valor>{formatBRL(valor)}</Valor>
        <QrCode value={copiaCola} label="QR Code do PIX" size={200} level="L" />
      </Centro>
      <Input label="PIX copia e cola" readOnly value={copiaCola} />
      <Button type="button" onClick={() => void copiar(copiaCola)}>
        {copia === "copiado" ? "Código copiado" : "Copiar código PIX"}
      </Button>
      {copia === "falhou" && <Legenda role="alert">Selecione e copie o código acima.</Legenda>}
      <Legenda $centro role="status">
        Aguardando pagamento{expiracao && ` · expira às ${hora(expiracao)}`}
      </Legenda>
      <Legenda $centro>
        A tela muda sozinha quando o pagamento for confirmado. Enquanto o PIX estiver aberto, o balcão não recebe esta mensalidade.
      </Legenda>
    </>
  );
}

export function PixTela({ id }: { id: number }) {
  return (
    <Estreito>
      <Pix id={id} />
    </Estreito>
  );
}
