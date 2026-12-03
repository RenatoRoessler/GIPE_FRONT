"use client";

import { useWakeLock } from "@/components/patio/ComprovanteDigital/useWakeLock";
import { PlateDisplay } from "@/components/ui/PlateDisplay";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatBRL } from "@/lib/money";
import type { ContratoResumo, VeiculoNoPatio } from "@/types/areaMensalista";
import { BotaoLink, Cartao, CartaoLink, Estreito, Grade, Legenda, Linha, Mono, Secao, TextoContratoBox, TextoLink } from "./Area.styles";
import { Consulta, ListaDados, TituloTela } from "./comum";
import { dataCompleta, diaMes, hora, tomDaSituacao } from "./format";
import { useContrato, useContratos, usePatioCliente, usePatioDoContrato, useTextoContrato } from "./queries";
import { TicketPatio } from "./TicketPatio";

export const rotaPix = (id: number) => `/mensalista/pagamentos/${id}/pix`;

function CartaoContrato({ contrato: c, noPatio }: { contrato: ContratoResumo; noPatio: boolean }) {
  return (
    <Cartao>
      <CartaoLink href={`/mensalista/contratos/${c.mensalistaId}`}>
        <Linha>
          <strong>{c.tipoMensal}</strong>
          <StatusBadge tone={tomDaSituacao(c.situacao)}>{c.situacaoTexto || c.situacao}</StatusBadge>
        </Linha>
        <Linha $inicio>
          {c.placas.map((placa) => (
            <PlateDisplay key={placa} value={placa} size="sm" />
          ))}
          {noPatio && <Legenda as="span">no pátio agora</Legenda>}
        </Linha>
        {c.proximoVencimento && (
          <Legenda>
            Vencimento {diaMes(c.proximoVencimento)} · {formatBRL(c.valorPendente ?? c.valorMensalidade)}
          </Legenda>
        )}
      </CartaoLink>
      {c.pagamentoDigitalDisponivel && <BotaoLink href={rotaPix(c.mensalistaId)}>Pagar com PIX</BotaoLink>}
    </Cartao>
  );
}

export function ContratosTela() {
  const contratos = useContratos();
  const patio = usePatioCliente().data?.veiculos ?? [];
  return (
    <>
      <TituloTela>Meus contratos</TituloTela>
      <Consulta query={contratos}>
        {(lista) =>
          lista.length === 0 ? (
            <Legenda>Nenhum contrato aceito nesta conta.</Legenda>
          ) : (
            [...new Set(lista.map((c) => c.estacionamento))].map((estacionamento) => (
              <section key={estacionamento} aria-label={estacionamento}>
                <Secao>{estacionamento}</Secao>
                <Grade>
                  {lista
                    .filter((c) => c.estacionamento === estacionamento)
                    .map((c) => (
                      <CartaoContrato key={c.mensalistaId} contrato={c} noPatio={patio.some((v) => v.mensalistaId === c.mensalistaId)} />
                    ))}
                </Grade>
              </section>
            ))
          )
        }
      </Consulta>
    </>
  );
}

function CartaoVeiculo({ veiculo: v, id }: { veiculo: VeiculoNoPatio; id: number }) {
  return (
    <Cartao>
      <CartaoLink href={`/mensalista/contratos/${id}/comprovante/${encodeURIComponent(v.placa)}`}>
        <Linha>
          <PlateDisplay value={v.placa} size="sm" />
          <StatusBadge tone={v.avulso ? "avulso" : "mensal"}>{v.avulso ? "Entrou como avulso" : "Mensalista"}</StatusBadge>
        </Linha>
        <Legenda>
          Entrou às <Mono>{hora(v.dataHoraEntrada)}</Mono> · {v.permanencia}
        </Legenda>
        {v.avulso && v.valorAtual !== null && <Legenda>Valor até agora: {formatBRL(v.valorAtual)}</Legenda>}
        <strong>Ver comprovante ›</strong>
      </CartaoLink>
    </Cartao>
  );
}

export function DetalheTela({ id }: { id: number }) {
  const contrato = useContrato(id);
  const patio = usePatioDoContrato(id);
  const outros = (useContratos().data ?? []).filter((c) => c.mensalistaId !== id);

  return (
    <>
      <TextoLink href="/mensalista/contratos">‹ Voltar</TextoLink>
      <Consulta query={contrato}>
        {(c) => (
          <>
            <TituloTela>{c.tipoMensal}</TituloTela>
            <Legenda>
              {c.estacionamento} · mensalista desde {dataCompleta(c.dataAceite)}
            </Legenda>
            <Grade>
              <section>
                <Secao>No pátio agora</Secao>
                <Consulta query={patio}>
                  {({ veiculos }) =>
                    veiculos.length === 0 ? (
                      <Legenda>Nenhum veículo deste contrato no pátio agora.</Legenda>
                    ) : (
                      veiculos.map((v) => <CartaoVeiculo key={v.placa} veiculo={v} id={id} />)
                    )
                  }
                </Consulta>
              </section>
              <section>
                <Secao>Mensalidade</Secao>
                <Cartao>
                  <Linha>
                    <strong>{c.proximoVencimento ? `Vencimento ${diaMes(c.proximoVencimento)}` : "Sem cobrança aberta"}</strong>
                    <StatusBadge tone={tomDaSituacao(c.situacao)}>{c.situacaoTexto || c.situacao}</StatusBadge>
                  </Linha>
                  {c.pagamentoDigitalDisponivel ? (
                    <BotaoLink href={rotaPix(id)}>Pagar com PIX</BotaoLink>
                  ) : (
                    c.proximoVencimento && (
                      <Legenda>
                        {c.pagamentoAbreEm ? `O pagamento pelo app abre em ${diaMes(c.pagamentoAbreEm)}.` : "Faça o pagamento no estacionamento."}
                      </Legenda>
                    )
                  )}
                </Cartao>
              </section>
              <section>
                <Secao>Contrato</Secao>
                <Cartao>
                  <ListaDados
                    itens={[
                      ["Contratante", c.contratante.nome],
                      ["Documento", c.contratante.documento],
                      ["Tipo", `${c.tipoMensal} · ${formatBRL(c.valorMensalidade)}`],
                      ["Dias", c.dias || "—"],
                      ...(c.horario ? ([["Horário", c.horario]] as [string, string][]) : []),
                      ["Vagas", c.quantidadeVagas ?? "—"],
                      ["Cobrança", c.diaVencimento ? `Todo dia ${c.diaVencimento}` : "—"],
                    ]}
                  />
                  <TextoLink href={`/mensalista/contratos/${id}/texto`}>Ver contrato aceito ›</TextoLink>
                </Cartao>
              </section>
              <section>
                <Secao>Veículos</Secao>
                <Cartao>
                  {c.veiculos.map((v) => (
                    <Linha key={v.placa}>
                      <PlateDisplay value={v.placa} size="sm" />
                      <Legenda as="span">{[v.modelo, v.cor, v.categoria].filter(Boolean).join(" · ")}</Legenda>
                    </Linha>
                  ))}
                </Cartao>
              </section>
            </Grade>
            {outros.length > 0 && <Secao>Outros contratos</Secao>}
            <Grade>
              {outros.map((o) => (
                <BotaoLink $secundario key={o.mensalistaId} href={`/mensalista/contratos/${o.mensalistaId}`}>
                  {o.tipoMensal} · {o.estacionamento}
                </BotaoLink>
              ))}
            </Grade>
          </>
        )}
      </Consulta>
    </>
  );
}

export function ComprovanteTela({ id, placa }: { id: number; placa: string }) {
  const patio = usePatioDoContrato(id);
  useWakeLock();
  return (
    <Estreito>
      <TextoLink href={`/mensalista/contratos/${id}`}>‹ Voltar</TextoLink>
      <TituloTela>Comprovante</TituloTela>
      <Consulta query={patio}>
        {({ veiculos }) => {
          const veiculo = veiculos.find((v) => v.placa === placa);
          if (veiculo) {
            return (
              <>
                <TicketPatio veiculo={veiculo} />
                <Legenda $centro>Esta tela atualiza sozinha quando a saída for registrada.</Legenda>
              </>
            );
          }
          return (
            <Cartao>
              <Legenda role="status">A saída deste veículo já foi registrada.</Legenda>
              <BotaoLink $secundario href="/mensalista/utilizacao">
                Ver em Utilização
              </BotaoLink>
            </Cartao>
          );
        }}
      </Consulta>
    </Estreito>
  );
}

export function TextoTela({ id }: { id: number }) {
  const texto = useTextoContrato(id);
  return (
    <>
      <TextoLink href={`/mensalista/contratos/${id}`}>‹ Voltar</TextoLink>
      <TituloTela>Contrato aceito</TituloTela>
      <Consulta query={texto}>
        {(t) => (
          <>
            <Legenda>
              Versão {t.versao} · aceito em {dataCompleta(t.dataAceite)}
            </Legenda>
            <Cartao>
              <strong>{t.titulo}</strong>
              <TextoContratoBox>{t.conteudo}</TextoContratoBox>
            </Cartao>
            <Legenda style={{ overflowWrap: "anywhere" }}>
              <Mono>SHA-256 {t.hash}</Mono>
            </Legenda>
          </>
        )}
      </Consulta>
    </>
  );
}
