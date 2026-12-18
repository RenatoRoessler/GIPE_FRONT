"use client";

import { useId } from "react";
import { formatDate } from "@/components/caixa/format";
import { Button } from "@/components/ui/Button";
import { PainelDetalhe } from "@/components/ui/ListaDetalhe";
import { Modal } from "@/components/ui/Modal";
import { PlateDisplay } from "@/components/ui/PlateDisplay";
import { Skeleton } from "@/components/ui/Skeleton";
import { StageTrack } from "@/components/ui/StageTrack";
import type { ToastVariant } from "@/components/ui/Toast";
import { TIPO_PESSOA, type Mensalista, type SituacaoMensalista } from "@/types/mensalista";
import {
  formatCategoria,
  formatDocumentoMensalista,
  formatValor,
  formatVencimento,
  maskCpfParcial,
} from "../format";
import { formatDiaCobranca, podeRegistrarPagamento } from "../pagamento";
import { apresentarSituacao } from "../SituacaoMensalista";
import { derivarSituacao, precisaDoContrato } from "../situacao";
import { useContratoMensalista } from "../useContratosMensalistas";
import { useReenviarContrato } from "../useReenviarContrato";
import { BotaoAcessoApp } from "./BotaoAcessoApp";
import {
  CondutorList,
  EmptyText,
  NextStep,
  Section,
  SectionTitle,
  Summary,
  VeiculoInfo,
  VeiculoItem,
  VeiculoList,
} from "./MensalistaFichaModal.styles";

export interface MensalistaFichaModalProps {
  mensalista: Mensalista;
  onClose: () => void;
  // Troca a ficha pelo formulário de edição.
  onEditar: (mensalista: Mensalista) => void;
  // Troca a ficha pelo modal de pagamento, levando a situação já derivada.
  onReceberPagamento: (mensalista: Mensalista, situacao: SituacaoMensalista) => void;
  onToast: (message: string, variant?: ToastVariant) => void;
  // Em tela larga a ficha fica num painel ao lado da lista, sem bloquear a tela; senão, é um modal.
  modo?: "modal" | "painel";
}

// O que o operador deve entender sobre o contrato e o que falta para o mensalista ficar ativo.
// O que o operador deve saber antes de receber: o primeiro pagamento depende do aceite do contrato.
function fraseDoPagamento(situacao: SituacaoMensalista): string | null {
  const estado = podeRegistrarPagamento(situacao);
  if (!estado.pode) {
    return estado.motivo === "carregando"
      ? "Consultando o contrato…"
      : "O primeiro pagamento só é liberado depois do aceite do contrato.";
  }
  return estado.primeiroPagamento ? "O primeiro pagamento ativa o cadastro." : null;
}

function fraseProximoPasso(situacao: SituacaoMensalista): string {
  switch (situacao.kind) {
    case "ativo":
      return "Mensalista ativo.";
    case "aguardando-aceite":
      return situacao.expiraEm
        ? `Aguardando o aceite do mensalista. O link vence em ${formatDate(situacao.expiraEm)}.`
        : "Aguardando o aceite do mensalista.";
    case "link-vencido":
      return "O link do contrato venceu. Reenvie para o mensalista aceitar.";
    case "aguardando-pagamento":
      return `${situacao.aceitoEm ? `Contrato aceito em ${formatDate(situacao.aceitoEm)}. ` : "Contrato aceito. "}O mensalista fica ativo após o primeiro pagamento.`;
    case "sem-contrato":
      return "Este mensalista ainda não tem contrato. Envie para ele aceitar.";
    case "inativo":
      return "Mensalista inativo.";
    case "desconhecida":
      return "Não foi possível consultar o contrato agora.";
    case "carregando":
      return "";
  }
}

export function MensalistaFichaModal({
  mensalista,
  onClose,
  onEditar,
  onReceberPagamento,
  onToast,
  modo = "modal",
}: MensalistaFichaModalProps) {
  const pagamentoAjudaId = useId();
  const dependeDoContrato = precisaDoContrato(mensalista);
  const contrato = useContratoMensalista(mensalista.mensalistaId, dependeDoContrato);
  const situacao = derivarSituacao(mensalista, dependeDoContrato ? contrato : undefined, new Date());
  const apresentacao = apresentarSituacao(situacao);
  const pagamento = podeRegistrarPagamento(situacao);
  const fraseDePagamento = fraseDoPagamento(situacao);
  const acaoDeContrato = apresentacao?.action === "Reenviar" || apresentacao?.action === "Enviar contrato" ? apresentacao.action : null;

  const { reenviar, reenviandoId } = useReenviarContrato({
    onSuccess: ({ email }) =>
      onToast(`Novo link enviado para ${email}. Vale por 7 dias; o link anterior deixa de funcionar.`),
    onError: (message) => onToast(message, "error"),
  });
  const reenviando = reenviandoId === mensalista.mensalistaId;

  const documentoLabel = mensalista.tipoPessoa === TIPO_PESSOA.Juridica ? "CNPJ" : "CPF";
  const resumo = [
    `${documentoLabel} ${formatDocumentoMensalista(mensalista)}`,
    mensalista.tipoMensal,
    formatCategoria(mensalista.categoria),
    formatValor(mensalista.valorMensalidade),
  ].join(" · ");
  const juridica = mensalista.tipoPessoa === TIPO_PESSOA.Juridica;

  const rodape = (
    <>
      {acaoDeContrato && (
        <Button
          type="button"
          variant="secondary"
          disabled={reenviando}
          onClick={() => reenviar(mensalista.mensalistaId)}
        >
          {reenviando ? "Reenviando…" : acaoDeContrato === "Reenviar" ? "Reenviar contrato" : "Enviar contrato"}
        </Button>
      )}
      {/* Só com contrato aceito: aguardando o pagamento ou já ativo. */}
      {(situacao.kind === "aguardando-pagamento" || situacao.kind === "ativo") && (
        <BotaoAcessoApp mensalistaId={mensalista.mensalistaId} onToast={onToast} />
      )}
      <Button type="button" variant="secondary" onClick={() => onEditar(mensalista)}>
        Editar
      </Button>
      {/* aria-disabled (e não disabled) mantém o botão focável, e o motivo é lido pelo leitor de tela. */}
      <Button
        type="button"
        aria-disabled={pagamento.pode ? undefined : true}
        aria-describedby={pagamento.pode ? undefined : pagamentoAjudaId}
        onClick={() => {
          if (pagamento.pode) {
            onReceberPagamento(mensalista, situacao);
          }
        }}
      >
        Registrar pagamento
      </Button>
    </>
  );

  const corpo = (
    <>
      <Summary>{resumo}</Summary>

      <Section aria-label="Contrato">
        <SectionTitle>Contrato</SectionTitle>
        {apresentacao ? (
          <>
            {apresentacao.stages && (
              <StageTrack
                stages={apresentacao.stages}
                size="md"
                tone={apresentacao.trackTone}
                label={`Situação de ${mensalista.nome}`}
              />
            )}
            <NextStep>{fraseProximoPasso(situacao)}</NextStep>
          </>
        ) : (
          <div role="status" aria-label="Carregando contrato">
            <Skeleton height="40px" />
          </div>
        )}
      </Section>

      <Section aria-label="Pagamento">
        <SectionTitle>Pagamento</SectionTitle>
        <NextStep>
          {[
            `Vencimento ${formatVencimento(mensalista.diaVencimento)}`,
            mensalista.dataProximoVencimento ? `próximo em ${formatDiaCobranca(mensalista.dataProximoVencimento)}` : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </NextStep>
        <NextStep>{`Mensalidade ${formatValor(mensalista.valorMensalidade)}`}</NextStep>
        {fraseDePagamento && (
          <NextStep id={pagamentoAjudaId} role={pagamento.pode ? undefined : "status"}>
            {fraseDePagamento}
          </NextStep>
        )}
      </Section>

      <Section aria-label="Veículos">
        <SectionTitle>{`Veículos (${mensalista.veiculos.length})`}</SectionTitle>
        {mensalista.veiculos.length === 0 ? (
          <EmptyText>Nenhum veículo cadastrado.</EmptyText>
        ) : (
          <VeiculoList>
            {mensalista.veiculos.map((veiculo) => (
              <VeiculoItem key={veiculo.placa}>
                <PlateDisplay value={veiculo.placa} size="sm" />
                <VeiculoInfo>
                  <span>{[veiculo.modelo, veiculo.cor, formatCategoria(veiculo.categoria)].filter(Boolean).join(" · ")}</span>
                  {juridica && veiculo.condutores.length > 0 && (
                    <CondutorList aria-label={`Condutores de ${veiculo.placa}`}>
                      {veiculo.condutores.map((condutor) => (
                        <li key={condutor.cpf}>{`${condutor.nome} (${maskCpfParcial(condutor.cpf)})`}</li>
                      ))}
                    </CondutorList>
                  )}
                </VeiculoInfo>
              </VeiculoItem>
            ))}
          </VeiculoList>
        )}
      </Section>
    </>
  );

  if (modo === "painel") {
    return (
      <PainelDetalhe titulo={mensalista.nome} onFechar={onClose} rodape={rodape}>
        {corpo}
      </PainelDetalhe>
    );
  }

  return (
    <Modal open title={mensalista.nome} onClose={onClose} size="lg" footer={rodape}>
      {corpo}
    </Modal>
  );
}
