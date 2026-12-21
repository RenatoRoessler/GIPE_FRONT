"use client";

import { useEffect, useRef, useState } from "react";
import { BackButton } from "@/components/ui/BackButton";
import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { InlineNotice } from "@/components/ui/InlineNotice";
import { OptionGroup, type OptionGroupOption } from "@/components/ui/OptionGroup";
import { PlateDisplay } from "@/components/ui/PlateDisplay";
import { Skeleton } from "@/components/ui/Skeleton";
import { ApiError } from "@/lib/api/errors";
import { formatBRL } from "@/lib/money";
import { FORMA_PAGAMENTO } from "@/types/caixa";
import type { RecebimentoResumo } from "@/types/recebimentoAntecipado";
import type { EntradaRegistrada } from "@/types/veiculo";
import { mensagensDoErro } from "../EntradaVeiculoModal/entradaVeiculo";
import { CreditoIcon, DebitoIcon, DinheiroIcon, PixIcon } from "../saidaIcons";
import { useMeiosPagamento } from "../useMeiosPagamento";
import { MEIO_UNICO_HINT, SEM_MEIOS_MESSAGE } from "../PagamentoSaida/PagamentoSaida";
import { Hint, VisuallyHidden } from "../Saida.styles";
import {
  faixaPadrao,
  formaPadrao,
  rotuloDoPeriodo,
  rotuloLongoDoPeriodo,
  textoBotao,
  textoLimite,
} from "./recebimentoAntecipado";
import { Identificacao, Rodape, Ticket, Wrapper } from "./RecebimentoAntecipado.styles";
import { ResumoPeriodo } from "./ResumoPeriodo";
import { usePagamentoAntecipado } from "./usePagamentoAntecipado";
import { useTabelaAntecipado } from "./useTabelaAntecipado";

const ICONES: Record<string, OptionGroupOption["icon"]> = {
  [String(FORMA_PAGAMENTO.Dinheiro)]: DinheiroIcon,
  [String(FORMA_PAGAMENTO.Pix)]: PixIcon,
  [String(FORMA_PAGAMENTO.CartaoCredito)]: CreditoIcon,
  [String(FORMA_PAGAMENTO.CartaoDebito)]: DebitoIcon,
};

const SEM_FAIXAS = "Esta tabela de preço não tem períodos para cobrar antecipado.";
const TIMEOUT_MENSAGEM = "Não foi possível confirmar o recebimento. Confira o caixa antes de tentar de novo.";

export interface RecebimentoAntecipadoStepProps {
  entrada: Pick<EntradaRegistrada, "patioId" | "placa" | "sequencial" | "dataHoraEntrada">;
  onVoltar: () => void;
  onRecebido: (recebimento: RecebimentoResumo) => void;
  // Avisa quem controla o modal (voltar e fechar travam) enquanto o recebimento é enviado.
  onEnviandoChange?: (enviando: boolean) => void;
}

function mensagensDoRecebimento(error: Error): string[] {
  return error instanceof ApiError && error.kind === "timeout" ? [TIMEOUT_MENSAGEM] : mensagensDoErro(error);
}

// Etapa "Cobrar antecipado": o operador escolhe o período e a forma e recebe o valor da tabela, sem digitar nada.
export function RecebimentoAntecipadoStep({ entrada, onVoltar, onRecebido, onEnviandoChange }: RecebimentoAntecipadoStepProps) {
  const tabela = useTabelaAntecipado(entrada);
  const meios = useMeiosPagamento();
  const pagamento = usePagamentoAntecipado(entrada.patioId);
  const enviandoRef = useRef(false);

  // Só guarda o que o operador escolheu; o padrão é derivado a cada render, quando os dados chegam.
  const [periodoEscolhido, setPeriodoEscolhido] = useState<number | null>(null);
  const [formaEscolhida, setFormaEscolhida] = useState<string | null>(null);

  const enviando = pagamento.isPending;
  useEffect(() => {
    onEnviandoChange?.(enviando);
  }, [enviando, onEnviandoChange]);

  const faixas = tabela.data?.faixas ?? [];
  const faixa = faixas.find((item) => item.minutos === periodoEscolhido) ?? faixaPadrao(faixas);
  const opcoesDeForma = meios.status === "pronto" ? meios.opcoes : [];
  const forma = opcoesDeForma.find((opcao) => opcao.value === formaEscolhida)?.value ?? formaPadrao(opcoesDeForma);
  const pronto = faixa !== null && forma !== null;

  const opcoesDePeriodo: OptionGroupOption[] = faixas.map((item) => ({
    value: String(item.minutos),
    label: rotuloDoPeriodo(item),
    sublabel: formatBRL(item.valor),
    ariaLabel: `${rotuloLongoDoPeriodo(item)}, ${formatBRL(item.valor)}, ${textoLimite(item).toLowerCase()}`,
  }));
  const opcoesDeFormaComIcone: OptionGroupOption[] = opcoesDeForma.map((opcao) => ({ ...opcao, icon: ICONES[opcao.value] }));

  function receber() {
    if (!faixa || !forma || enviandoRef.current) {
      return;
    }
    enviandoRef.current = true;
    pagamento.mutate(
      { valor: faixa.valor, formaPagamento: Number(forma) },
      {
        onSuccess: () => onRecebido({ valor: faixa.valor, forma, limite: textoLimite(faixa) }),
        onSettled: () => {
          enviandoRef.current = false;
        },
      },
    );
  }

  return (
    <Wrapper>
      <BackButton onClick={onVoltar} disabled={enviando}>
        Voltar
      </BackButton>
      <Identificacao>
        <Ticket>{`Nº ${entrada.sequencial}`}</Ticket>
        <PlateDisplay value={entrada.placa} size="sm" />
      </Identificacao>

      {pagamento.isError && (
        <ErrorBanner role="alert">
          {mensagensDoRecebimento(pagamento.error).map((mensagem) => (
            <div key={mensagem}>{mensagem}</div>
          ))}
        </ErrorBanner>
      )}

      {tabela.isPending ? (
        <div role="status" aria-busy="true" aria-label="Carregando valores">
          <Skeleton height="140px" />
          <VisuallyHidden>Carregando valores…</VisuallyHidden>
        </div>
      ) : tabela.isError || faixas.length === 0 ? (
        <>
          <ErrorBanner role="alert">
            {tabela.isError ? "Não foi possível carregar os valores. Tente de novo." : SEM_FAIXAS}
          </ErrorBanner>
          <Button type="button" variant="secondary" onClick={() => void tabela.refetch()}>
            Tentar de novo
          </Button>
        </>
      ) : (
        <>
          <OptionGroup
            legend="Por quanto tempo?"
            options={opcoesDePeriodo}
            value={faixa ? String(faixa.minutos) : ""}
            onChange={(valor) => setPeriodoEscolhido(Number(valor))}
            disabled={enviando}
            columns={4}
          />
          {faixa && <ResumoPeriodo faixa={faixa} />}
        </>
      )}

      {meios.status === "carregando" ? (
        <div role="status" aria-busy="true" aria-label="Carregando meios de pagamento">
          <Skeleton height="92px" />
          <VisuallyHidden>Carregando meios de pagamento…</VisuallyHidden>
        </div>
      ) : meios.status === "erro" ? (
        <>
          <ErrorBanner role="alert">{meios.mensagem}</ErrorBanner>
          <Button type="button" variant="secondary" onClick={meios.refetch}>
            Tentar novamente
          </Button>
        </>
      ) : meios.status === "vazio" ? (
        <ErrorBanner role="alert">{SEM_MEIOS_MESSAGE}</ErrorBanner>
      ) : (
        <OptionGroup
          legend="Forma de pagamento"
          options={opcoesDeFormaComIcone}
          value={forma ?? ""}
          onChange={setFormaEscolhida}
          disabled={enviando}
          columns={4}
        />
      )}

      {faixa && (
        <InlineNotice>
          {`O carro continua no pátio. Se passar das ${faixa.horaLimite}${faixa.proximoDia ? " de amanhã" : ""}, o cliente paga só a diferença na saída.`}
        </InlineNotice>
      )}

      <Rodape>
        {meios.status === "pronto" && meios.opcoes.length === 1 && <Hint>{MEIO_UNICO_HINT}</Hint>}
        <Button type="button" disabled={!pronto || enviando} onClick={receber}>
          {enviando ? "Registrando recebimento…" : pronto ? textoBotao(faixa.valor, forma) : "Receber"}
        </Button>
      </Rodape>
    </Wrapper>
  );
}
