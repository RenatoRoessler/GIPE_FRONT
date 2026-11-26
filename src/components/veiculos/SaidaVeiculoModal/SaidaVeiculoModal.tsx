"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { Modal } from "@/components/ui/Modal";
import { formatBRL } from "@/lib/money";
import type { SaidaBusca } from "@/types/saida";
import { BuscaManualSaida } from "../BuscaManualSaida";
import { LeitorQrSaida } from "../LeitorQrSaida";
import { PagamentoSaida } from "../PagamentoSaida";
import { ReciboSaidaStep } from "../ReciboSaidaStep";
import { ResumoSaida } from "../ResumoSaida";
import { getFormaAntecipadaLabel, pagoAntecipado, valorACobrar } from "../saida";
import { Hint } from "../Saida.styles";
import { Column, FaseConteudo, FaseTitulo, Layout, NotaRodape } from "./SaidaVeiculoModal.styles";
import { useSaidaFlow, type SaidaFase } from "./useSaidaFlow";

export interface SaidaVeiculoModalProps {
  onClose: () => void;
  onSuccess: (message: string) => void;
  // Veículo já escolhido (vindo da lista do pátio): abre direto em "Confirmar saída".
  buscaInicial?: SaidaBusca;
}

const TITULOS: Record<SaidaFase, string> = {
  pesquisa: "Localizar veículo",
  pagamento: "Confirmar saída",
  recibo: "Saída registrada",
};

// Lido pelo leitor de tela quando o foco chega ao título da fase. Sem cobrança não há pagamento a confirmar.
function anuncioDaFase(fase: SaidaFase, semCobranca: boolean, antecipado: boolean): string {
  if (fase === "pesquisa") {
    return "Pesquisa de veículo.";
  }
  if (fase === "pagamento") {
    const base = semCobranca ? "Veículo encontrado. Confirme os dados." : "Veículo encontrado. Confirme os dados e o pagamento.";
    if (!antecipado) {
      return base;
    }
    return `${base} ${semCobranca ? "O valor já foi pago antecipadamente." : "Parte do valor já foi paga antecipadamente."}`;
  }
  return "";
}

export function SaidaVeiculoModal({ onClose, onSuccess, buscaInicial }: SaidaVeiculoModalProps) {
  const flow = useSaidaFlow({ buscaInicial });
  const [confirmingClose, setConfirmingClose] = useState(false);
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const faseAnterior = useRef(flow.fase);

  const { consulta, fase, pagamento, semCobranca, valorAnterior } = flow;
  const antecipado = consulta ? pagoAntecipado(consulta) : null;
  const podeConfirmar = consulta !== null && pagamento?.canConfirm === true && !flow.enviando;

  // Na troca de fase o foco vai ao título da nova fase; na abertura vale o foco padrão do diálogo.
  useEffect(() => {
    if (faseAnterior.current !== fase) {
      faseAnterior.current = fase;
      tituloRef.current?.focus();
    }
  }, [fase]);

  function handleClose() {
    if (flow.isBusy) {
      return;
    }
    if (flow.hasProgress) {
      setConfirmingClose(true);
      return;
    }
    onClose();
  }

  // O aviso aparece ao concluir: com o modal aberto ele ficaria atrás do fundo do diálogo.
  function handleConcluir() {
    onSuccess("Saída realizada com sucesso.");
    onClose();
  }

  if (fase === "recibo" && flow.consultaRecibo && flow.resultado) {
    return (
      <Modal open title={TITULOS.recibo} size="lg" closeOnBackdrop={false} onClose={handleConcluir}>
        <ReciboSaidaStep consulta={flow.consultaRecibo} resultado={flow.resultado} onConcluir={handleConcluir} />
      </Modal>
    );
  }

  const textoConfirmar = valorAnterior !== null ? "Confirmar novo valor" : "Confirmar Saída";
  const rotulo = flow.enviando
    ? "Registrando…"
    : consulta
      ? `${textoConfirmar} · ${semCobranca ? "Sem cobrança" : formatBRL(valorACobrar(consulta))}`
      : "Confirmar Saída";

  const footer =
    fase === "pagamento" ? (
      <>
        {!semCobranca && flow.meios.status === "carregando" && <NotaRodape role="status">Carregando meios de pagamento…</NotaRodape>}
        <Button type="button" variant="secondary" onClick={flow.voltar} disabled={flow.enviando}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          Voltar para a pesquisa
        </Button>
        <Button type="button" onClick={flow.confirmar} disabled={!podeConfirmar}>
          {rotulo}
        </Button>
      </>
    ) : (
      <Button type="button" variant="secondary" onClick={handleClose} disabled={flow.isBusy}>
        Cancelar
      </Button>
    );

  return (
    <Modal open title={TITULOS[fase]} size="lg" closeOnBackdrop={false} onClose={handleClose} footer={footer}>
      <FaseConteudo key={fase}>
        <FaseTitulo ref={tituloRef} tabIndex={-1}>
          {fase === "pagamento" && !consulta ? "Procurando o veículo no pátio." : anuncioDaFase(fase, semCobranca, antecipado !== null)}
        </FaseTitulo>
        {fase === "pesquisa" ? (
          <Layout>
            <Column>
              <LeitorQrSaida
                buscando={flow.buscando}
                onToken={flow.handleToken}
                onInvalido={flow.handleQrInvalido}
              />
            </Column>
            <Column>
              <BuscaManualSaida
                values={flow.buscaValues}
                errors={flow.buscaErrors}
                onChange={flow.handleBuscaChange}
                onEnter={flow.handleBuscaEnter}
                aviso={flow.aviso}
              />
            </Column>
          </Layout>
        ) : (
          <Layout>
            <Column>
              <ResumoSaida consulta={consulta} valorAnterior={valorAnterior} />
              {flow.aviso && <ErrorBanner role="status">{flow.aviso}</ErrorBanner>}
            </Column>
            <Column>
              {flow.erroRegistro && <ErrorBanner role="alert">{flow.erroRegistro}</ErrorBanner>}
              {semCobranca ? (
                <Hint>
                  {antecipado
                    ? `Pago antecipadamente por ${getFormaAntecipadaLabel(antecipado.forma)}. Nada a cobrar nesta saída.`
                    : "Sem pagamento nesta saída."}
                </Hint>
              ) : (
                <PagamentoSaida
                  consulta={consulta}
                  meios={flow.meios}
                  forma={flow.forma}
                  recebido={flow.recebido}
                  atalho={flow.atalho}
                  onAtalhoChange={flow.selecionarAtalho}
                  onFormaChange={flow.setForma}
                  onRecebidoChange={flow.setRecebido}
                  onEnter={flow.confirmar}
                  disabled={flow.enviando}
                />
              )}
            </Column>
          </Layout>
        )}
      </FaseConteudo>
      {confirmingClose && (
        <ConfirmDialog
          title="Cancelar a saída?"
          message="A saída em andamento será descartada e nada será registrado."
          confirmLabel="Descartar"
          cancelLabel="Continuar saída"
          onConfirm={onClose}
          onCancel={() => setConfirmingClose(false)}
        />
      )}
    </Modal>
  );
}
