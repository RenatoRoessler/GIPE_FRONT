"use client";

import { useWakeLock } from "@/components/patio/ComprovanteDigital/useWakeLock";
import { Aviso, BotaoLink, Cartao, Grade, Legenda } from "./Area.styles";
import { Consulta, TituloTela } from "./comum";
import { useConta, usePatioCliente } from "./queries";
import { TicketPatio } from "./TicketPatio";

function textoDoPatio(quantidade: number) {
  if (quantidade === 0) return "Nenhum carro seu no pátio agora";
  return quantidade === 1 ? "Seu carro está no pátio" : `Seus ${quantidade} carros estão no pátio`;
}

export function InicioTela() {
  const nome = useConta().data?.nome.split(" ")[0];
  const patio = usePatioCliente();
  useWakeLock();

  return (
    <>
      <TituloTela>{nome ? `Olá, ${nome}` : "Olá"}</TituloTela>
      <Consulta query={patio}>
        {({ veiculos, cobrancasParaPagar }) => (
          <>
            <Legenda role="status">{textoDoPatio(veiculos.length)}</Legenda>
            {cobrancasParaPagar.length > 0 && (
              <Aviso>
                <strong>
                  {cobrancasParaPagar.length === 1 ? "1 mensalidade para pagar" : `${cobrancasParaPagar.length} mensalidades para pagar`}
                </strong>
                <span>{cobrancasParaPagar.map((c) => `${c.tipoMensal}: ${c.situacaoTexto}`).join(" · ")}</span>
                <BotaoLink $secundario href="/mensalista/pagamentos">
                  Ver pagamentos
                </BotaoLink>
              </Aviso>
            )}
            {veiculos.length > 0 && (
              <Grade>
                {veiculos.map((veiculo) => (
                  <TicketPatio key={`${veiculo.mensalistaId}-${veiculo.placa}`} veiculo={veiculo} />
                ))}
              </Grade>
            )}
            {veiculos.length === 0 ? (
              <Cartao>
                <Legenda $centro>Quando um carro dos seus contratos entrar no estacionamento, o ticket aparece aqui.</Legenda>
                <BotaoLink $secundario href="/mensalista/utilizacao">
                  Ver entradas e saídas
                </BotaoLink>
              </Cartao>
            ) : (
              <Legenda $centro>O ticket atualiza sozinho. Na saída, o operador lê o código ou a placa.</Legenda>
            )}
          </>
        )}
      </Consulta>
    </>
  );
}
