"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { CampoValor } from "@/components/ui/CampoValor";
import { InlineNotice } from "@/components/ui/InlineNotice";
import { QuickAmountChips } from "@/components/ui/QuickAmountChips";
import { formatBRL } from "@/lib/money";
import type { GorjetaRecibo as GorjetaReciboDados } from "@/types/veiculo";
import { GorjetaConfirmada } from "./GorjetaConfirmada";
import { AcaoSecundaria, Apoio, Bloco, BotaoLargo, Erro, Painel, Resumo, Rotulo, ValorResumo } from "./GorjetaRecibo.styles";
import { gorjetaPaga, gorjetaPendente, mensagemDaFaixa, OPCAO_OUTRO, opcoesDeValor, valorEscolhido, valorValido } from "./gorjeta";
import type { ErroGorjeta } from "./useGorjeta";

export interface GorjetaReciboProps {
  // Bloco `gorjeta` do recibo; nulo quando a empresa não a oferece.
  gorjeta: GorjetaReciboDados | null | undefined;
  gerando: boolean;
  erro: ErroGorjeta | null;
  // Escolhe esse valor (ou retoma o mesmo, que devolve o mesmo Pix) e abre a tela do Pix.
  onEscolher: (valor: number) => void;
  onLimparErro: () => void;
}

const TEXTO_DO_ERRO: Record<Exclude<ErroGorjeta, "sem-conta">, string> = {
  indisponivel: "Não foi possível gerar o Pix. Tente novamente.",
  limite: "Muitas tentativas. Aguarde um instante e tente de novo.",
  falha: "Não foi possível gerar o Pix. Verifique sua conexão e tente novamente.",
};

function Avisos({ erro }: { erro: ErroGorjeta | null }) {
  if (erro === "sem-conta") {
    return <InlineNotice>Não conseguimos gerar o pagamento agora. Tente de novo mais tarde.</InlineNotice>;
  }
  return erro ? <Erro role="alert">{TEXTO_DO_ERRO[erro]}</Erro> : null;
}

// Bloco de gorjeta do recibo: escolha do valor, gorjeta pendente de pagamento, gorjeta paga ou nada (sem oferta ou prazo encerrado).
export function GorjetaRecibo({ gorjeta, gerando, erro, onEscolher, onLimparErro }: GorjetaReciboProps) {
  const [opcao, setOpcao] = useState<string | null>(null);
  const [digitado, setDigitado] = useState("");
  const [trocando, setTrocando] = useState(false);

  if (!gorjeta) {
    return null;
  }

  if (gorjetaPaga(gorjeta)) {
    return <GorjetaConfirmada operador={gorjeta.operador} valor={gorjeta.valor} />;
  }

  if (!gorjeta.disponivel) {
    return null;
  }

  if (gorjetaPendente(gorjeta) && gorjeta.valor !== null && !trocando) {
    const valorPendente = gorjeta.valor;
    return (
      <Bloco aria-label="Gorjeta para o operador">
        <Rotulo>Gorjeta para o operador</Rotulo>
        <Resumo>
          <ValorResumo>{formatBRL(valorPendente)}</ValorResumo>
          <Apoio>
            Gorjeta para <strong>{gorjeta.operador}</strong> aguardando pagamento.
          </Apoio>
        </Resumo>
        <Avisos erro={erro} />
        <BotaoLargo>
          <Button type="button" disabled={gerando} onClick={() => onEscolher(valorPendente)}>
            {gerando ? "Gerando Pix..." : "Continuar pagando"}
          </Button>
          <AcaoSecundaria type="button" disabled={gerando} onClick={() => setTrocando(true)}>
            Escolher outro valor
          </AcaoSecundaria>
        </BotaoLargo>
      </Bloco>
    );
  }

  const valor = valorEscolhido(opcao, digitado, gorjeta);
  const outro = opcao === OPCAO_OUTRO;
  const erroDoCampo = outro && digitado !== "" && valorValido(digitado, gorjeta.valorMinimo, gorjeta.valorMaximo) === null;

  function escolherOpcao(nova: string) {
    onLimparErro();
    setOpcao(nova);
  }

  return (
    <Bloco aria-label="Gorjeta para o operador">
      <Rotulo>Gorjeta para o operador</Rotulo>
      <Apoio>
        Gostou do atendimento de <strong>{gorjeta.operador}</strong>? Agradeça com uma gorjeta por Pix.
      </Apoio>
      <Painel>
        <QuickAmountChips legend="Valor da gorjeta" options={opcoesDeValor(gorjeta.sugestoes)} value={opcao} onChange={escolherOpcao} disabled={gerando} />
        {outro && (
          <CampoValor
            label="Outro valor"
            value={digitado}
            onChange={setDigitado}
            disabled={gerando}
            autoFocus
            error={erroDoCampo ? mensagemDaFaixa(gorjeta.valorMinimo, gorjeta.valorMaximo) : undefined}
            esperado={erroDoCampo ? undefined : `Entre ${formatBRL(gorjeta.valorMinimo)} e ${formatBRL(gorjeta.valorMaximo)}.`}
          />
        )}
      </Painel>
      <Avisos erro={erro} />
      <BotaoLargo>
        <Button type="button" disabled={valor === null || gerando} onClick={() => valor !== null && onEscolher(valor)}>
          {gerando ? "Gerando Pix..." : valor === null ? "Escolha um valor" : `Dar gorjeta de ${formatBRL(valor)}`}
        </Button>
        <Apoio>O valor vai direto para o estacionamento e o operador.</Apoio>
      </BotaoLargo>
    </Bloco>
  );
}
