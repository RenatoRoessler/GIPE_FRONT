"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { RecebimentoOnline } from "@/components/configuracoes/RecebimentoOnline";
import { useConfiguracao, useSalvarConfiguracao } from "@/components/configuracoes/useConfiguracao";
import { useConexao } from "@/components/configuracoes/useRecebimento";
import { useConcluirImplantacao } from "@/components/onboarding/useOnboarding";
import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { Link } from "@/components/ui/Link";
import { Switch } from "@/components/ui/Switch";
import { Text } from "@/components/ui/Text";
import { adiarImplantacao, marcarConexaoDaImplantacao } from "@/lib/implantacao";
import { Cartao, Rodape } from "./Implantacao.styles";
import { Moldura } from "./Moldura";
import { URL_SUPORTE } from "./suporte";

export function PassoPagamento() {
  const router = useRouter();
  const conectada = useConexao().data?.conectado === true;
  const { configuracao, carregada } = useConfiguracao();
  const salvar = useSalvarConfiguracao();
  const finalizar = useConcluirImplantacao();
  const [concluido, setConcluido] = useState(false);

  // O back só desliga a implantação se a chamada der certo; falhando, o fluxo continua aberto para tentar de novo.
  function concluir() {
    finalizar.mutate(undefined, {
      onSuccess: () => {
        marcarConexaoDaImplantacao(false);
        adiarImplantacao();
        setConcluido(true);
      },
    });
  }

  return (
    <Moldura
      passo={4}
      opcional
      voltarPara="/implantacao?passo=precos"
      titulo="Receber pagamento online"
      apoio="O cliente paga Pix ou cartão pelo ticket digital e o dinheiro cai direto na sua conta."
    >
      <RecebimentoOnline semCabecalho rotaDeRetorno="/implantacao?passo=pagamento" aoConectar={() => marcarConexaoDaImplantacao(true)} />

      {conectada && carregada && (
        <Cartao>
          <Switch
            label="Recebimento Digital"
            checked={configuracao.recebimentoDigital}
            disabled={salvar.isPending}
            onCheckedChange={(recebimentoDigital) => salvar.mutate({ ...configuracao, recebimentoDigital })}
          />
          <Text variant="muted">O cliente paga por Pix pelo comprovante, antes de chegar à saída.</Text>
          {salvar.isError && <ErrorBanner role="alert">{salvar.error.message}</ErrorBanner>}
        </Cartao>
      )}

      <Text variant="muted">Você entra no site da própria conta para autorizar. A Murel nunca vê sua senha e pode ser desconectada quando quiser.</Text>
      <Link href={URL_SUPORTE} target="_blank" rel="noopener noreferrer">
        Ainda não tenho conta no Mercado Pago
      </Link>

      <Rodape>
        {concluido && (
          <Cartao role="status">
            <Text>Pátio aberto. Já dá para registrar a primeira entrada.</Text>
          </Cartao>
        )}
        {finalizar.isError && <ErrorBanner role="alert">{finalizar.error.message}</ErrorBanner>}
        <Button type="button" disabled={finalizar.isPending} onClick={concluido ? () => router.push("/patio") : concluir}>
          {concluido ? "Ir para o pátio" : finalizar.isPending ? "Concluindo…" : conectada ? "Concluir e abrir o pátio" : "Pular e abrir o pátio"}
        </Button>
        <Text variant="muted">
          {conectada ? "Conta conectada." : "Sem isso, o caixa recebe só no balcão. Dá para conectar depois em Mais › Configurações."}
        </Text>
      </Rodape>
    </Moldura>
  );
}
