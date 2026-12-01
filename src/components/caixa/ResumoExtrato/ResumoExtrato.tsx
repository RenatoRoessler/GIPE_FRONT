"use client";

import type { CaixaFechado, Movimento } from "@/types/caixa";
import { totaisPorForma } from "../agregados";
import { InfoList, Panel } from "../Caixa.styles";
import { Diferenca } from "../Diferenca";
import { formatDateTime, formatMoeda } from "../format";
import { somarMovimentos } from "../movimentos";
import { formasDoResumo } from "../resumo";
import { Aviso, Forma, Formas, FormasTitulo, ListaFormas } from "./ResumoExtrato.styles";

export interface ResumoExtratoProps {
  // Só existe quando a pessoa chegou pela lista de caixas anteriores.
  caixa?: CaixaFechado;
  // undefined = movimentos ainda carregando.
  movimentos?: Movimento[];
}

function quantidadeLabel(quantidade: number): string {
  return quantidade === 1 ? "1 ticket" : `${quantidade} tickets`;
}

// O mesmo resumo em qualquer largura: período, responsáveis, fundo, entradas, saídas, diferença e entradas por forma.
export function ResumoExtrato({ caixa, movimentos }: ResumoExtratoProps) {
  const totais = movimentos ? somarMovimentos(movimentos) : null;
  const formas = movimentos ? formasDoResumo(totaisPorForma(movimentos)) : null;

  return (
    <Panel aria-label="Resumo do caixa">
      <InfoList>
        {caixa && (
          <>
            <div>
              <dt>Aberto em</dt>
              <dd>
                {formatDateTime(caixa.dataHoraAbertura)}
                {caixa.abriu ? ` por ${caixa.abriu}` : ""}
              </dd>
            </div>
            <div>
              <dt>Fechado em</dt>
              <dd>
                {formatDateTime(caixa.dataHoraFechamento ?? null)}
                {caixa.fechou ? ` por ${caixa.fechou}` : ""}
              </dd>
            </div>
            <div>
              <dt>Fundo de caixa</dt>
              <dd>{formatMoeda(caixa.valorFundoCaixa)}</dd>
            </div>
            <div>
              <dt>Diferença do fechamento</dt>
              <dd>
                <Diferenca value={caixa.totalDiferenca ?? null} semConferencia="Sem conferência" />
              </dd>
            </div>
          </>
        )}
        {totais && (
          <>
            <div>
              <dt>Entradas</dt>
              <dd>{formatMoeda(totais.entradas)}</dd>
            </div>
            <div>
              <dt>Saídas e retiradas</dt>
              <dd>{formatMoeda(totais.saidas)}</dd>
            </div>
          </>
        )}
      </InfoList>
      {!caixa && <Aviso>Período, responsáveis e diferença aparecem ao abrir o extrato pela lista de caixas anteriores.</Aviso>}
      {formas && (
        <Formas aria-label="Entradas por forma de pagamento">
          <FormasTitulo>Entradas por forma de pagamento</FormasTitulo>
          <ListaFormas>
            {formas.map((forma) => (
              <Forma key={forma.formaPagamento}>
                <small>{forma.rotulo}</small>
                <strong>{formatMoeda(forma.valor)}</strong>
                <small>{quantidadeLabel(forma.quantidade)}</small>
              </Forma>
            ))}
          </ListaFormas>
        </Formas>
      )}
    </Panel>
  );
}
