"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { formatTime } from "@/components/caixa/format";
import { Button } from "@/components/ui/Button";
import { QrCode } from "@/components/ui/QrCode";
import { formatBRL } from "@/lib/money";
import type { PagamentoPixPedido } from "@/types/veiculo";
import { ContagemValidade } from "./ContagemValidade";
import { estadoDoCodigo, segundosRestantes } from "./pagamentoPix";
import {
  BarraTopo,
  BotaoLargo,
  BotaoVoltar,
  Cartao,
  CartaoStatus,
  CopiaECola,
  Corpo,
  Divisor,
  Instrucao,
  Legenda,
  MensagemErro,
  Ponto,
  QrApagavel,
  Rotulo,
  SoLeitor,
  TituloTela,
  ValorPix,
} from "./PagamentoPix.styles";
import type { ErroPix } from "./usePagamentoPix";

export interface PagamentoPixTelaProps {
  // Usados só nos textos padrão (rótulo e legenda do ticket); quem passa `rotulo` e `legenda` não precisa deles.
  empresa?: string;
  placa?: string;
  // Título da tela, rótulo acima do valor, legenda abaixo dele e nome acessível do botão de voltar. Padrão: o do ticket.
  titulo?: string;
  rotulo?: string;
  legenda?: ReactNode;
  rotuloVoltar?: string;
  pedido: PagamentoPixPedido;
  // "Agora" do servidor, para a contagem de validade.
  agoraServidorMs: number;
  gerando: boolean;
  erroAoGerar: ErroPix | null;
  // A consulta do status está falhando (a página tenta de novo sozinha).
  consultaFalhando: boolean;
  onVoltar: () => void;
  onGerarNovo: () => void;
}

type Copia = "inicial" | "copiado" | "manual";

const COPIADO_POR_MS = 2_500;

const TEXTO_DO_BOTAO: Record<Copia, string> = {
  inicial: "Copiar código Pix",
  copiado: "Código copiado",
  manual: "Selecione e copie o código",
};

function selecionar(elemento: HTMLElement | null) {
  const selecao = window.getSelection();
  if (!elemento || !selecao) {
    return;
  }
  const faixa = document.createRange();
  faixa.selectNodeContents(elemento);
  selecao.removeAllRanges();
  selecao.addRange(faixa);
}

export function PagamentoPixTela({
  empresa,
  placa,
  titulo: tituloDaTela = "Pagar com Pix",
  rotulo = empresa,
  legenda,
  rotuloVoltar = "Voltar ao ticket",
  pedido,
  agoraServidorMs,
  gerando,
  erroAoGerar,
  consultaFalhando,
  onVoltar,
  onGerarNovo,
}: PagamentoPixTelaProps) {
  const titulo = useRef<HTMLHeadingElement>(null);
  const codigo = useRef<HTMLDivElement>(null);
  const [copia, setCopia] = useState<Copia>("inicial");

  // Ao entrar na tela, o foco vai para o título (leitores de tela anunciam a mudança de tela).
  useEffect(() => {
    titulo.current?.focus();
  }, []);

  useEffect(() => {
    if (copia === "inicial") {
      return;
    }
    const espera = setTimeout(() => setCopia("inicial"), COPIADO_POR_MS);
    return () => clearTimeout(espera);
  }, [copia]);

  const segundos = segundosRestantes(pedido.expiraEm, agoraServidorMs);
  const expirado = estadoDoCodigo(segundos) === "expirado";

  async function copiar() {
    try {
      await navigator.clipboard.writeText(pedido.copiaECola);
      setCopia("copiado");
    } catch {
      // Sem permissão ou sem suporte: deixa o código selecionado para o cliente copiar à mão.
      selecionar(codigo.current);
      setCopia("manual");
    }
  }

  return (
    <Corpo>
      <BarraTopo>
        <BotaoVoltar type="button" onClick={onVoltar} aria-label={rotuloVoltar}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </BotaoVoltar>
        <TituloTela ref={titulo} tabIndex={-1}>
          {tituloDaTela}
        </TituloTela>
      </BarraTopo>

      <Cartao $centro aria-label="Valor do Pix">
        <Rotulo>{rotulo}</Rotulo>
        <ValorPix>{formatBRL(pedido.valor)}</ValorPix>
        <Legenda>
          {legenda ?? (
            <>
              Placa <strong>{placa}</strong>
              {pedido.cobreAte && <> · saída liberada até {formatTime(pedido.cobreAte)}</>}
            </>
          )}
        </Legenda>
        <ContagemValidade segundos={segundos} />
      </Cartao>

      <Cartao $centro aria-label="Código do Pix">
        <Instrucao>Copie o código e cole no app do seu banco</Instrucao>
        <CopiaECola ref={codigo} $apagado={expirado} data-testid="pix-copia-cola">
          {pedido.copiaECola}
        </CopiaECola>
        {expirado ? (
          <>
            <MensagemErro role="status">Este código expirou. Gere um novo para pagar.</MensagemErro>
            <BotaoLargo>
              <Button type="button" onClick={onGerarNovo} disabled={gerando}>
                {gerando ? "Gerando Pix..." : "Gerar novo código"}
              </Button>
            </BotaoLargo>
          </>
        ) : (
          <BotaoLargo>
            <Button type="button" onClick={() => void copiar()}>
              {TEXTO_DO_BOTAO[copia]}
            </Button>
          </BotaoLargo>
        )}
        {erroAoGerar && <MensagemErro role="alert">Não foi possível gerar um novo código. Tente novamente.</MensagemErro>}
        <Divisor>ou leia o QR em outro aparelho</Divisor>
        <QrApagavel $apagado={expirado}>
          <QrCode value={pedido.copiaECola} label="QR code do Pix" size={180} />
        </QrApagavel>
        <SoLeitor role="status">{copia === "copiado" ? "Código copiado." : copia === "manual" ? "Não foi possível copiar. Selecione o código e copie." : ""}</SoLeitor>
      </Cartao>

      <CartaoStatus role="status" aria-live="polite">
        <Ponto $tom={expirado ? "parado" : consultaFalhando ? "alerta" : "pix"} aria-hidden="true" />
        <span>{expirado ? "Código expirado" : consultaFalhando ? "Não conseguimos atualizar. Tentando de novo…" : "Aguardando pagamento"}</span>
      </CartaoStatus>
    </Corpo>
  );
}
