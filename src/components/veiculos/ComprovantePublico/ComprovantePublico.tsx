"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { ApiError } from "@/lib/api/errors";
import { consultarComprovante, consultarSituacaoComprovante } from "@/lib/api/services/patio";
import type { ComprovanteCliente } from "@/types/veiculo";
import { PagamentoConfirmado } from "./PagamentoConfirmado";
import { PagamentoPixTela } from "./PagamentoPixTela";
import {
  diferencaRelogio,
  estaPago,
  intervaloDeConsultaMs,
  pixPendente,
  telaEfetiva,
  type TelaPagamento,
} from "./pagamentoPix";
import { baixarReciboPixPdf } from "./reciboPixPdf";
import { SaidaRegistrada } from "./SaidaRegistrada";
import { Page } from "./ComprovanteBase";
import { Ticket } from "./Ticket";
import { desfechoDaSituacao } from "./situacaoSaida";
import { useAbrirRecibo } from "./useAbrirRecibo";
import { useAgoraServidor } from "./useAgoraServidor";
import { useSituacaoSaida } from "./useSituacaoSaida";
import { usePagamentoPix, type PagamentoPix } from "./usePagamentoPix";
import { Card, Message, SkeletonStack, Top } from "./ComprovantePublico.styles";

export interface ComprovantePublicoProps {
  token: string;
}

// Também usado pela rota quando o token já é inválido no servidor (sem chamar a API).
export function ComprovanteNaoEncontrado() {
  return (
    <Page>
      <Message>
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M21 21l-4.3-4.3M8.5 11h5" />
        </svg>
        <h1>Comprovante não encontrado</h1>
        <p>Confira o QR code ou procure o operador do estacionamento.</p>
      </Message>
    </Page>
  );
}

function Carregando() {
  return (
    <Page>
      <Top aria-hidden="true">
        <Skeleton width="40%" height="12px" />
        <Skeleton width="70%" height="24px" />
        <Skeleton width="55%" height="14px" />
      </Top>
      <Card role="status" aria-busy="true" aria-label="Carregando comprovante">
        <SkeletonStack>
          <Skeleton width="45%" height="12px" />
          <Skeleton width="60%" height="56px" />
          <Skeleton width="50%" height="14px" />
        </SkeletonStack>
        <Skeleton height="96px" />
      </Card>
    </Page>
  );
}

interface ComprovanteProps {
  comprovante: ComprovanteCliente;
  pagamento: PagamentoPix;
  // Quanto o relógio do servidor está à frente do aparelho, medido quando o comprovante chegou.
  diferencaRelogioMs: number;
  // A atualização automática do status está falhando (o comprovante já exibido continua valendo).
  consultaFalhando: boolean;
}

// Troca de tela do pagamento: volta ao topo (a tela nova começa do início).
function useRolarAoTrocarDeTela(tela: TelaPagamento) {
  const anterior = useRef(tela);
  useEffect(() => {
    if (anterior.current !== tela) {
      anterior.current = tela;
      window.scrollTo(0, 0);
    }
  }, [tela]);
}

function Comprovante({ comprovante, pagamento, diferencaRelogioMs, consultaFalhando }: ComprovanteProps) {
  const pago = estaPago(comprovante);
  const tela = telaEfetiva(pago, pagamento.escolhida);
  const agoraServidorMs = useAgoraServidor(diferencaRelogioMs, tela === "pix" ? 1_000 : 30_000);
  useRolarAoTrocarDeTela(tela);

  const digital = comprovante.pagamentoDigital;
  const { pedido } = pagamento;

  if (tela === "pix" && pedido) {
    return (
      <Page>
        <PagamentoPixTela
          empresa={comprovante.razaoSocial}
          placa={comprovante.placa}
          pedido={pedido}
          agoraServidorMs={agoraServidorMs}
          gerando={pagamento.gerando}
          erroAoGerar={pagamento.erro}
          consultaFalhando={consultaFalhando}
          onVoltar={pagamento.voltar}
          onGerarNovo={pagamento.gerarPix}
        />
      </Page>
    );
  }

  if (tela === "pago") {
    const valorPago = digital?.valor ?? pedido?.valor ?? comprovante.valorAtual;
    const cobreAte = digital?.cobreAte ?? pedido?.cobreAte ?? null;
    const pagoEm = digital?.pagoEm ?? null;
    const idPix = digital?.idPix ?? pedido?.idPix ?? null;
    return (
      <Page>
        <PagamentoConfirmado
          token={comprovante.token}
          placa={comprovante.placa}
          valor={valorPago}
          cobreAte={cobreAte}
          pagoEm={pagoEm}
          idPix={idPix}
          agoraServidorMs={agoraServidorMs}
          onVerTicket={pagamento.verTicket}
          onBaixarRecibo={() => baixarReciboPixPdf(comprovante, { valor: valorPago, cobreAte, pagoEm, idPix })}
        />
      </Page>
    );
  }

  return (
    <Ticket comprovante={comprovante} pagamento={pagamento} pago={pago} />
  );
}

export function ComprovantePublico({ token }: ComprovantePublicoProps) {
  const pagamento = usePagamentoPix(token);
  const { pedido, escolhida } = pagamento;

  // Sem Pix aguardando pagamento a página não se atualiza sozinha, como antes. Com ele, consulta o status em intervalos
  // curtos (mais espaçados se o servidor limitar as consultas) e de novo ao voltar para a aba.
  const pendenteEm = (query: { state: { data: ComprovanteCliente | undefined; dataUpdatedAt: number } }) =>
    pixPendente({ comprovante: query.state.data, pedido, recebidoEmMs: query.state.dataUpdatedAt, agoraLocalMs: Date.now() });

  const { data, error, isPending, refetch, isFetching, dataUpdatedAt } = useQuery({
    queryKey: ["comprovante", token],
    queryFn: () => consultarComprovante(token),
    refetchOnWindowFocus: pendenteEm,
    refetchInterval: (query) =>
      intervaloDeConsultaMs({
        tela: telaEfetiva(query.state.data ? estaPago(query.state.data) : false, escolhida),
        pendente: pendenteEm(query),
        limitado: query.state.error instanceof ApiError && query.state.error.kind === "rate_limited",
      }),
    refetchIntervalInBackground: false,
    staleTime: 0,
  });

  const naoEncontrado = error instanceof ApiError && error.kind === "not_found";

  // Descobre sozinha que o veículo saiu (a tela só muda quando isso acontece).
  const { desfecho: desfechoDaVerificacao } = useSituacaoSaida(token, {
    ativo: data !== undefined && !naoEncontrado,
    pixConfirmado: data ? estaPago(data) : false,
  });

  // O comprovante sumiu: o veículo pode já ter saído (recibo ou saída sem valor). Consulta a situação uma vez.
  const conferencia = useQuery({
    queryKey: ["situacao-comprovante", token],
    queryFn: () => consultarSituacaoComprovante(token),
    enabled: naoEncontrado,
    retry: false,
    staleTime: 0,
  });
  const conferindoSaida = naoEncontrado && conferencia.isPending;
  const desfecho = desfechoDaVerificacao ?? (naoEncontrado && conferencia.data ? desfechoDaSituacao(conferencia.data) : null);

  useAbrirRecibo(desfecho?.tipo === "recibo" ? desfecho.tokenRecibo : null, pagamento.liberarHistorico);

  // O veículo já saiu: o ticket deixa de existir no comprovante e a situação diz o que mostrar.
  if (desfecho?.tipo === "recibo") {
    return <Carregando />;
  }

  if (desfecho?.tipo === "sem-valor") {
    return (
      <Page>
        <SaidaRegistrada dataHoraSaida={desfecho.dataHoraSaida} empresa={data?.razaoSocial} placa={data?.placa} />
      </Page>
    );
  }

  if (isPending) {
    return <Carregando />;
  }

  // Uma falha na atualização automática não derruba o comprovante já mostrado; só o "não encontrado" (ticket
  // encerrado) o substitui, e antes disso confere se o motivo é a saída já ter sido registrada.
  if (naoEncontrado) {
    return conferindoSaida ? <Carregando /> : <ComprovanteNaoEncontrado />;
  }

  if (data === undefined) {
    return (
      <Page>
        <Message role="alert">
          <h1>Não foi possível carregar o comprovante</h1>
          <p>Verifique sua conexão e tente novamente.</p>
          <Button type="button" onClick={() => void refetch()} disabled={isFetching}>
            {isFetching ? "Carregando..." : "Tentar novamente"}
          </Button>
        </Message>
      </Page>
    );
  }

  return (
    <Comprovante
      comprovante={data}
      pagamento={pagamento}
      diferencaRelogioMs={diferencaRelogio(data.dataHoraConsulta, dataUpdatedAt)}
      consultaFalhando={error !== null}
    />
  );
}
