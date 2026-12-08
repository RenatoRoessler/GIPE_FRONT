"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { Input } from "@/components/ui/Input";
import { OptionGroup } from "@/components/ui/OptionGroup";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { Text } from "@/components/ui/Text";
import { getConfiguracaoNota, salvarConfiguracaoNota } from "@/lib/api/services/notaFiscal";
import { marcarNotaFiscalConfigurada } from "@/lib/implantacao";
import { AMBIENTE_NFSE, type ConfiguracaoNotaPayload, MODO_EMISSAO, PADRAO_NFSE, REGIME_TRIBUTARIO } from "@/types/notaFiscal";
import { Rodape } from "./Implantacao.styles";
import { Moldura } from "./Moldura";

const PROXIMO = "/implantacao?passo=pagamento";

type Escolha = "nacional" | "prefeitura" | "automatica" | "depois";

const PADROES = { nacional: PADRAO_NFSE.Nacional, prefeitura: PADRAO_NFSE.Municipal } as const;

const REGIMES = [
  { value: REGIME_TRIBUTARIO.NaoOptanteSimples, label: "Não optante do Simples" },
  { value: REGIME_TRIBUTARIO.Mei, label: "MEI" },
  { value: REGIME_TRIBUTARIO.MeEppSimples, label: "ME/EPP do Simples" },
];

const OPCOES = [
  { value: "nacional", label: "Emissor Nacional", detail: "Emito no portal nacional (gov.br) e registro no Murel" },
  { value: "prefeitura", label: "Portal da prefeitura", detail: "Emito no site da prefeitura e registro no Murel" },
  { value: "automatica", label: "Automática", detail: "O Murel emite com o certificado A1", badge: "Em breve", disabled: true },
  { value: "depois", label: "Configurar depois", detail: "Não emito ou decido mais tarde" },
];

export function PassoNotaFiscal() {
  const router = useRouter();
  // Consulta serviços externos (CNPJ e CEP) e pode levar alguns segundos.
  const configuracao = useQuery({ queryKey: ["nota-fiscal", "configuracao"], queryFn: getConfiguracaoNota, refetchOnWindowFocus: false });
  const [escolhaFeita, setEscolhaFeita] = useState<Escolha | "">("");
  const [regimeFeito, setRegimeFeito] = useState("");
  const [municipioFeito, setMunicipioFeito] = useState<string | null>(null);
  const [tentou, setTentou] = useState(false);

  const atual = configuracao.data;
  // Já salva: marca a opção pelo padraoNfse. Sem salvar, o usuário escolhe.
  const doBack: Escolha | "" = atual?.configurada ? (atual.padraoNfse === PADRAO_NFSE.Nacional ? "nacional" : atual.padraoNfse === PADRAO_NFSE.Municipal ? "prefeitura" : "") : "";
  const escolha = escolhaFeita || doBack;
  // Só pergunta o que a API não conseguiu descobrir.
  const perguntaRegime = (atual?.regimeTributario ?? null) === null;
  const perguntaMunicipio = (atual?.codigoMunicipioIbge ?? null) === null;
  const regime = regimeFeito || (atual?.regimeTributario != null ? String(atual.regimeTributario) : "");
  const municipio = municipioFeito ?? atual?.codigoMunicipioIbge ?? "";

  const salvar = useMutation({
    mutationFn: (payload: ConfiguracaoNotaPayload) => salvarConfiguracaoNota(payload),
    onSuccess: () => {
      marcarNotaFiscalConfigurada();
      router.push(PROXIMO);
    },
  });

  const erroRegime = tentou && regime === "" ? "Informe o regime tributário" : undefined;
  const erroMunicipio = tentou && !/^\d{7}$/.test(municipio) ? "Informe o código IBGE do município (7 dígitos)" : undefined;

  // "Configurar depois" não chama o back: só segue o fluxo. O PUT regrava tudo, então vai o que o GET trouxe.
  // Por ora só o modo Assistido: o Automático exige o certificado A1. Primeiro cadastro sempre em Produção (o GET sugere o ambiente de testes).
  function continuar() {
    if (escolha !== "nacional" && escolha !== "prefeitura") {
      router.push(PROXIMO);
      return;
    }
    setTentou(true);
    if (regime === "" || !/^\d{7}$/.test(municipio)) return;
    salvar.mutate({
      padraoNfse: PADROES[escolha],
      modoEmissao: MODO_EMISSAO.Assistido,
      ambiente: AMBIENTE_NFSE.Producao,
      regimeTributario: Number(regime) as ConfiguracaoNotaPayload["regimeTributario"],
      codigoMunicipioIbge: municipio,
    });
  }

  return (
    <Moldura
      passo={4}
      opcional
      voltarPara="/implantacao?passo=precos"
      titulo="Nota fiscal de serviço"
      apoio="Escolha onde a nota é emitida. Dá para mudar depois em Mais › Configurações."
    >
      {configuracao.isPending ? (
        <Skeleton height="320px" />
      ) : (
        <>
          {configuracao.isError && <ErrorBanner role="alert">Não foi possível carregar a configuração. Tente novamente.</ErrorBanner>}
          <OptionGroup legend="Como você emite a nota fiscal de serviço?" variant="card" columns={1} options={OPCOES} value={escolha} onChange={(valor) => setEscolhaFeita(valor as Escolha)} disabled={salvar.isPending} />
          {(escolha === "nacional" || escolha === "prefeitura") && (
            <>
              {perguntaRegime && (
                <Select label="Regime tributário" required value={regime} error={erroRegime} onChange={(event) => setRegimeFeito(event.target.value)} disabled={salvar.isPending}>
                  <option value="">Selecione</option>
                  {REGIMES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </Select>
              )}
              {perguntaMunicipio && (
                <Input label="Código IBGE do município" required inputMode="numeric" maxLength={7} value={municipio} error={erroMunicipio} onChange={(event) => setMunicipioFeito(event.target.value.replace(/\D/g, ""))} disabled={salvar.isPending} />
              )}
            </>
          )}
        </>
      )}

      <Rodape>
        {salvar.isError && <ErrorBanner role="alert">{salvar.error.message}</ErrorBanner>}
        <Button type="button" disabled={configuracao.isPending || escolha === "" || salvar.isPending || salvar.isSuccess} onClick={continuar}>
          {salvar.isPending ? "Salvando…" : "Salvar e continuar"}
        </Button>
        <Text variant="muted">A emissão automática chega em breve, com o certificado A1.</Text>
      </Rodape>
    </Moldura>
  );
}
