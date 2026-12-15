"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BackButton } from "@/components/ui/BackButton";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Tabs } from "@/components/ui/Tabs";
import { Text } from "@/components/ui/Text";
import { Toast } from "@/components/ui/Toast";
import type { PrecoView } from "@/types/preco";
import { InfoPreco } from "../InfoPreco";
import { MenuAcoesPreco } from "../MenuAcoesPreco";
import { PrecoSemana } from "../PrecoSemana";
import { situacaoDoPreco, tipoDoPreco } from "../filtros";
import { getTipoRegraLabel } from "../format";
import { useEncerrarVigencia } from "../PrecosCockpit/useEncerrarVigencia";
import { SITUACAO_BADGE } from "../situacao";
import { SimuladorCobranca } from "../SimuladorCobranca";
import { TarifaPreco } from "../TarifaPreco";
import { Abas, Acoes, Cabecalho, Detalhe, EditarLink, Estado, Identificacao, Meta, SkeletonBloco, Tipo, Titulo, VoltarArea } from "./PrecoDetalhe.styles";

export type AbaDetalhe = "tarifa" | "semana" | "simular" | "info";

const ABAS = [
  { id: "tarifa", label: "Tarifa" },
  { id: "semana", label: "Semana" },
  { id: "simular", label: "Simular" },
  { id: "info", label: "Info" },
];

export const TABELA_INEXISTENTE_MESSAGE = "Esta tabela de preço não existe mais.";
export const VIGENCIA_ENCERRADA_MESSAGE = "Vigência encerrada.";
export const ENCERRAR_ERRO_MESSAGE = "Não foi possível encerrar a vigência. Tente novamente.";

export interface PrecoDetalheProps {
  estado: "pronto" | "carregando" | "inexistente";
  preco?: PrecoView | null;
  // Volta para a lista (botão "Tabelas de preço").
  onVoltar?: () => void;
}

function Esqueleto() {
  return (
    <Detalhe role="status" aria-busy="true" aria-label="Carregando tabela de preço">
      <SkeletonBloco>
        <Skeleton height="36px" width="60%" />
        <Skeleton height="20px" width="40%" />
      </SkeletonBloco>
      <Skeleton height="44px" />
      <Skeleton height="220px" />
    </Detalhe>
  );
}

export function PrecoDetalhe({ estado, preco, onVoltar }: Readonly<PrecoDetalheProps>) {
  const router = useRouter();
  const encerrar = useEncerrarVigencia();
  const [aba, setAba] = useState<AbaDetalhe>("tarifa");
  const [confirmando, setConfirmando] = useState(false);
  const [aviso, setAviso] = useState<{ mensagem: string; variant: "success" | "error" } | null>(null);

  if (estado === "carregando") {
    return <Esqueleto />;
  }

  if (estado === "inexistente" || !preco) {
    return (
      <Estado>
        {onVoltar && (
          <VoltarArea>
            <BackButton onClick={onVoltar}>Tabelas de preço</BackButton>
          </VoltarArea>
        )}
        <Text variant="muted">{TABELA_INEXISTENTE_MESSAGE}</Text>
        {onVoltar && (
          <Button type="button" variant="secondary" onClick={onVoltar}>
            Ver as tabelas
          </Button>
        )}
      </Estado>
    );
  }

  const agora = new Date();
  const situacaoChave = situacaoDoPreco(preco, agora);
  const situacao = SITUACAO_BADGE[situacaoChave];
  const tipo = tipoDoPreco(preco);

  function confirmarEncerramento() {
    setConfirmando(false);
    if (!preco) {
      return;
    }
    encerrar.mutate(preco, {
      onSuccess: () => setAviso({ mensagem: VIGENCIA_ENCERRADA_MESSAGE, variant: "success" }),
      onError: () => setAviso({ mensagem: ENCERRAR_ERRO_MESSAGE, variant: "error" }),
    });
  }

  return (
    <Detalhe aria-labelledby={`detalhe-titulo-${preco.rotatividadeId}`}>
      {aviso && <Toast message={aviso.mensagem} variant={aviso.variant} onDismiss={() => setAviso(null)} />}
      {onVoltar && (
        <VoltarArea>
          <BackButton onClick={onVoltar}>Tabelas de preço</BackButton>
        </VoltarArea>
      )}

      <Cabecalho>
        <Identificacao>
          <Titulo id={`detalhe-titulo-${preco.rotatividadeId}`}>{preco.descricao}</Titulo>
          <Meta>
            <Tipo $tipo={tipo}>{getTipoRegraLabel(preco.tipoRegra)}</Tipo>
            <StatusBadge tone={situacao.tone}>{situacao.label}</StatusBadge>
          </Meta>
        </Identificacao>
        <Acoes>
          <EditarLink href={`/precos/${preco.rotatividadeId}/editar`} aria-label={`Editar ${preco.descricao}`}>
            Editar
          </EditarLink>
          <MenuAcoesPreco
            onDuplicar={() => router.push(`/precos/novo?copiarDe=${preco.rotatividadeId}`)}
            onEncerrar={situacaoChave === "vigente" && !encerrar.isPending ? () => setConfirmando(true) : undefined}
          />
        </Acoes>
      </Cabecalho>

      <Abas>
        <Tabs tabs={ABAS} value={aba} onChange={(id) => setAba(id as AbaDetalhe)} aria-label="Detalhes da tabela de preço" variant="segmentada">
          {aba === "tarifa" && <TarifaPreco preco={preco} />}
          {aba === "semana" && <PrecoSemana regras={preco.regras} />}
          {aba === "simular" && <SimuladorCobranca key={preco.rotatividadeId} preco={preco} />}
          {aba === "info" && <InfoPreco preco={preco} agora={agora} />}
        </Tabs>
      </Abas>

      {confirmando && (
        <ConfirmDialog
          title="Encerrar vigência"
          message={`A tabela "${preco.descricao}" deixa de valer agora. Entradas novas passam a usar outra tabela.`}
          confirmLabel="Encerrar vigência"
          cancelLabel="Cancelar"
          onConfirm={confirmarEncerramento}
          onCancel={() => setConfirmando(false)}
        />
      )}
    </Detalhe>
  );
}
