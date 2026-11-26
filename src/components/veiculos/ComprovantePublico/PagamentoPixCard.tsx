"use client";

import { formatTime } from "@/components/caixa/format";
import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { formatBRL } from "@/lib/money";
import { AvisoInverso, BotaoLargo, CartaoEscuro, ChipPix, Rotulo, TopoPix } from "./PagamentoPix.styles";
import type { ErroPix } from "./usePagamentoPix";

export interface PagamentoPixCardProps {
  valor: number;
  // `undefined`: ainda não se sabe; `null`: o valor não sobe mais; texto: até quando o valor cobre a permanência.
  cobreAte: string | null | undefined;
  gerando: boolean;
  erro: ErroPix | null;
  onPagar: () => void;
}

function Explicacao({ valor, cobreAte }: Pick<PagamentoPixCardProps, "valor" | "cobreAte">) {
  const pago = <strong>{formatBRL(valor)}</strong>;
  if (typeof cobreAte === "string") {
    return (
      <p>
        Pagando {pago} pelo Pix, a saída fica liberada até <strong>{formatTime(cobreAte)}</strong>. Passou disso, só a diferença é cobrada na
        saída.
      </p>
    );
  }
  if (cobreAte === null) {
    return <p>Pagando {pago} pelo Pix, você já sai liberado: não há nada a mais para pagar na saída.</p>;
  }
  return <p>Pagando {pago} pelo Pix, você sai sem fila. Se passar do tempo coberto, só a diferença é cobrada na saída.</p>;
}

// Cartão do ticket que convida a pagar por Pix; só é renderizado quando o pagamento digital está disponível.
export function PagamentoPixCard({ valor, cobreAte, gerando, erro, onPagar }: PagamentoPixCardProps) {
  return (
    <CartaoEscuro aria-label="Pagamento antecipado">
      <TopoPix>
        <ChipPix>Pix</ChipPix>
        <Rotulo>Pagamento antecipado</Rotulo>
      </TopoPix>
      {erro === "indisponivel" ? (
        <AvisoInverso role="status">Pix indisponível no momento. Você pode pagar na saída.</AvisoInverso>
      ) : (
        <>
          <Explicacao valor={valor} cobreAte={cobreAte} />
          {erro === "falha" && <ErrorBanner role="alert">Não foi possível gerar o Pix. Tente novamente.</ErrorBanner>}
          <BotaoLargo>
            <Button type="button" onClick={onPagar} disabled={gerando}>
              {gerando ? "Gerando Pix..." : `Pagar ${formatBRL(valor)} com Pix`}
            </Button>
          </BotaoLargo>
        </>
      )}
    </CartaoEscuro>
  );
}
