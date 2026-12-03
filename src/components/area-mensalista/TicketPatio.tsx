"use client";

import { linkDoTicket } from "@/components/patio/ticketLink";
import { PlateDisplay } from "@/components/ui/PlateDisplay";
import { QrCode } from "@/components/ui/QrCode";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatBRL } from "@/lib/money";
import type { VeiculoNoPatio } from "@/types/areaMensalista";
import { Aviso, Cartao, Centro, Codigo, Legenda, Linha, Valor } from "./Area.styles";
import { ListaDados } from "./comum";
import { diaMes, hora } from "./format";

export function TicketPatio({ veiculo: v }: { veiculo: VeiculoNoPatio }) {
  const codigo = v.token.length === 8 ? `${v.token.slice(0, 4)}·${v.token.slice(4)}` : v.token;
  return (
    <Cartao as="article" aria-label={`Ticket do ${v.placa}`}>
      <Linha>
        <Legenda>
          {v.tipoMensal} · {v.estacionamento}
        </Legenda>
        <StatusBadge tone={v.avulso ? "avulso" : "mensal"}>{v.avulso ? "P · Avulso" : "M · Mensalista"}</StatusBadge>
      </Linha>
      <Centro>
        <PlateDisplay value={v.placa} />
        <Legenda>{[v.modelo, v.cor].filter(Boolean).join(" · ")}</Legenda>
        {v.token && (
          <>
            <QrCode value={linkDoTicket(v.token)} label={`QR Code da saída do ${v.placa}`} />
            <Codigo>{codigo}</Codigo>
            <Legenda>Mostre este QR Code ao operador na saída</Legenda>
          </>
        )}
      </Centro>
      <ListaDados
        itens={[
          ["Entrada", `${diaMes(v.dataHoraEntrada)} ${hora(v.dataHoraEntrada)}`],
          ["Permanência", v.permanencia || "—"],
          ["Ticket", v.sequencial ?? "—"],
          ...(v.prisma ? ([["Prisma", v.prisma]] as [string, number][]) : []),
        ]}
      />
      <Centro>
        <Legenda>{v.avulso ? "Valor se sair agora" : "Coberto pela mensalidade"}</Legenda>
        <Valor>{v.valorAtual === null ? "Consulte no balcão" : formatBRL(v.valorAtual)}</Valor>
      </Centro>
      {v.proximaFaixa && (
        <Aviso>
          <strong>Próxima faixa às {hora(v.proximaFaixa.dataHora)}</strong>
          <span>O valor passa para {formatBRL(v.proximaFaixa.valor)}.</span>
        </Aviso>
      )}
    </Cartao>
  );
}
