"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Text } from "@/components/ui/Text";
import { CreditoIcon } from "@/components/veiculos/saidaIcons";
import { isForbiddenError } from "@/lib/api/errors";
import { PROVEDOR } from "@/types/recebimento";
import { useConexao, useDesconectar, useIniciarConexao, useLigarRecebimento } from "../useRecebimento";
import { Cartao, Icone, Provedor, Secao } from "./RecebimentoOnline.styles";

const ERRO_NA_AUTORIZACAO = "Não foi possível conectar o Mercado Pago. Tente novamente.";

export interface RecebimentoOnlineProps {
  // Quem já tem título e apoio próprios (primeiro acesso) esconde os da seção.
  semCabecalho?: boolean;
  rotaDeRetorno?: string;
  aoConectar?: () => void;
}

export function RecebimentoOnline({ semCabecalho = false, rotaDeRetorno = "/configuracoes", aoConectar }: RecebimentoOnlineProps) {
  const router = useRouter();
  const parametros = useSearchParams();
  // O resultado da autorização é lido uma vez; o endereço é limpo para recarregar não repetir o aviso.
  const [retorno] = useState(() => parametros.get("recebimento"));
  const conexao = useConexao();
  const iniciar = useIniciarConexao();
  const desconexao = useDesconectar();
  const [confirmando, setConfirmando] = useState(false);
  const { mutateAsync: ligar, isPending: ligando } = useLigarRecebimento();
  const [resultado, setResultado] = useState<"sucesso" | "falha" | null>(null);
  const jaLigou = useRef(false);

  useEffect(() => {
    if (retorno) router.replace(rotaDeRetorno, { scroll: false });
  }, [retorno, rotaDeRetorno, router]);

  // O parâmetro sozinho não prova a conexão: só vale com a confirmação da API.
  const confirmada = retorno === "conectado" && conexao.isFetchedAfterMount && conexao.data?.conectado === true;

  function ligarRecebimento() {
    void ligar().then(
      () => setResultado("sucesso"),
      () => setResultado("falha"),
    );
  }

  useEffect(() => {
    if (!confirmada || jaLigou.current) return;
    jaLigou.current = true;
    void ligar().then(
      () => setResultado("sucesso"),
      () => setResultado("falha"),
    );
  }, [confirmada, ligar]);

  if (isForbiddenError(conexao.error)) return null;

  const dados = conexao.data;
  if (dados && !dados.conectado && !dados.provedoresDisponiveis.includes(PROVEDOR.MercadoPago)) return null;

  // Depois de desconectar, o resultado da autorização que trouxe o usuário até aqui já não vale.
  const naoConectou = !desconexao.isSuccess && (retorno === "erro" || (retorno === "conectado" && conexao.isFetchedAfterMount && dados?.conectado === false));
  const abrindo = iniciar.isPending || iniciar.isSuccess;

  return (
    <Secao aria-label="Receber pagamento online">
      {!semCabecalho && (
        <>
          <Text variant="heading" as="h2">
            Receber pagamento online
          </Text>
          <Text variant="muted">O cliente paga Pix ou cartão pelo ticket digital e o dinheiro cai direto na sua conta. Escolha uma.</Text>
        </>
      )}

      {dados ? (
        <Cartao>
          <Provedor>
            <Icone aria-hidden="true">
              {CreditoIcon}
            </Icone>
            <div>
              <Text as="h3">Mercado Pago</Text>
              <Text variant="muted">Pix e cartão pelo ticket · taxa conforme seu plano MP</Text>
            </div>
          </Provedor>
          {iniciar.isError ? (
            <ErrorBanner role="alert">{iniciar.error.message}</ErrorBanner>
          ) : (
            naoConectou && !dados.conectado && <ErrorBanner role="alert">{ERRO_NA_AUTORIZACAO}</ErrorBanner>
          )}
          {dados.conectado ? (
            <>
              <div>
                <StatusBadge tone="success">Conectada</StatusBadge>
              </div>
              {desconexao.isError && <ErrorBanner role="alert">Não foi possível desconectar. {desconexao.error.message}</ErrorBanner>}
              <Button type="button" variant="secondary" disabled={desconexao.isPending} onClick={() => setConfirmando(true)}>
                {desconexao.isPending ? "Desconectando…" : "Desconectar"}
              </Button>
            </>
          ) : (
            <Button type="button" variant="secondary" disabled={abrindo} onClick={() => {
              desconexao.reset();
              aoConectar?.();
              iniciar.mutate(PROVEDOR.MercadoPago);
            }}>
              {abrindo ? "Abrindo o Mercado Pago…" : "Conectar Mercado Pago"}
            </Button>
          )}
        </Cartao>
      ) : conexao.isError ? (
        <>
          <ErrorBanner role="alert">{conexao.error.message}</ErrorBanner>
          <Button type="button" variant="secondary" disabled={conexao.isFetching} onClick={() => void conexao.refetch()}>
            Tentar novamente
          </Button>
        </>
      ) : (
        <Skeleton height="140px" />
      )}

      {confirmando && (
        <ConfirmDialog
          title="Desconectar o Mercado Pago?"
          message="Seus clientes deixam de pagar pelo ticket digital até você conectar uma conta de novo."
          cancelLabel="Manter conectada"
          confirmLabel="Desconectar"
          onCancel={() => setConfirmando(false)}
          onConfirm={() => {
            setConfirmando(false);
            desconexao.mutate();
          }}
        />
      )}

      <Modal
        open={resultado !== null}
        title={resultado === "falha" ? "Falta ligar o recebimento" : "Mercado Pago conectado"}
        titleAlign="center"
        fullScreenOnMobile={false}
        onClose={() => setResultado(null)}
        footer={
          resultado === "falha" ? (
            <Button type="button" disabled={ligando} onClick={ligarRecebimento}>
              {ligando ? "Tentando…" : "Tentar novamente"}
            </Button>
          ) : (
            <Button type="button" onClick={() => setResultado(null)}>
              Entendi
            </Button>
          )
        }
      >
        <Text>
          {resultado === "falha"
            ? "A conta foi conectada, mas não conseguimos ligar o recebimento online."
            : "Seus clientes já podem pagar pelo ticket digital."}
        </Text>
      </Modal>
    </Secao>
  );
}
