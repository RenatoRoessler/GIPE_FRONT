"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { estimarCobranca } from "@/components/precos/SimuladorCobranca";
import { Button } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { createPreco } from "@/lib/api/services/preco";
import { formatBRL } from "@/lib/money";
import { precoFaixasSchema, precoInfoSchema } from "@/lib/schemas/preco";
import { TIPO_CATEGORIA } from "@/types/preco";
import { Cartao, Grupo, Linha, Rodape, Topo } from "./Implantacao.styles";
import { Moldura } from "./Moldura";
import { paraPreco, paraSimulacao, TABELA_INICIAL, type TabelaDigitada } from "./modelo";
import { useTemTabela } from "./useTemTabela";

const PROXIMO = "/implantacao?passo=pagamento";

// Mensagens por campo, na chave do caminho do schema ("valorDiaria", "faixas.0.valor").
function validar(tabela: TabelaDigitada): Record<string, string> {
  const { info, faixas } = paraPreco(tabela);
  const issues = [precoInfoSchema.safeParse(info), precoFaixasSchema.safeParse({ faixas })].flatMap((resultado) => resultado.error?.issues ?? []);
  return Object.fromEntries(issues.map((issue) => [issue.path.join("."), issue.message]));
}

function Formulario() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [tabela, setTabela] = useState(TABELA_INICIAL);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [minutos, setMinutos] = useState(150);
  const salvar = useMutation({
    mutationFn: () => createPreco(paraPreco(tabela)),
    onSuccess: async () => {
      router.push(PROXIMO);
      await queryClient.invalidateQueries({ queryKey: ["precos"] });
    },
  });

  const mudar = (parte: Partial<TabelaDigitada>) => setTabela((atual) => ({ ...atual, ...parte }));
  const mudarFaixa = (id: number, parte: { horas?: string; valor?: string }) =>
    mudar({ faixas: tabela.faixas.map((faixa) => (faixa.id === id ? { ...faixa, ...parte } : faixa)) });
  const estimativa = estimarCobranca(paraSimulacao(tabela), TIPO_CATEGORIA.CarroMedio, minutos);

  function adicionarFaixa() {
    const id = Math.max(0, ...tabela.faixas.map((faixa) => faixa.id)) + 1;
    mudar({ faixas: [...tabela.faixas, { id, horas: "", valor: "" }] });
  }

  function enviar() {
    const encontrados = validar(tabela);
    setErros(encontrados);
    if (Object.keys(encontrados).length === 0) salvar.mutate();
  }

  const campo = (rotulo: string, chave: Exclude<keyof TabelaDigitada, "faixas">, erro: string, modo: "numeric" | "decimal" = "numeric") => (
    <Input label={rotulo} inputMode={modo} value={tabela[chave]} error={erros[erro]} onChange={(event) => mudar({ [chave]: event.target.value })} />
  );

  return (
    <>
      <Cartao>
        <Text variant="muted">FAIXAS</Text>
        {tabela.faixas.map((faixa, indice) => (
          <Linha key={faixa.id}>
            <Input
              label={`Até (h), faixa ${indice + 1}`}
              inputMode="numeric"
              value={faixa.horas}
              error={erros[`faixas.${indice}.minutosLimite`]}
              onChange={(event) => mudarFaixa(faixa.id, { horas: event.target.value.replace(/\D/g, "") })}
            />
            <Input
              label={`Valor (R$), faixa ${indice + 1}`}
              inputMode="decimal"
              value={faixa.valor}
              error={erros[`faixas.${indice}.valor`]}
              onChange={(event) => mudarFaixa(faixa.id, { valor: event.target.value })}
            />
            <Button
              type="button"
              variant="secondary"
              aria-label={`Remover faixa ${indice + 1}`}
              onClick={() => mudar({ faixas: tabela.faixas.filter((item) => item.id !== faixa.id) })}
            >
              Remover
            </Button>
          </Linha>
        ))}
        {erros.faixas && <ErrorBanner>{erros.faixas}</ErrorBanner>}
        <Button type="button" variant="secondary" onClick={adicionarFaixa}>
          Adicionar faixa
        </Button>
      </Cartao>

      <Grupo>
        <Text variant="muted">DIÁRIA</Text>
        <Linha>
          {campo("Período (h)", "periodoHoras", "periodoDiaria")}
          {campo("Diária (R$)", "valorDiaria", "valorDiaria", "decimal")}
          {campo("Adicional (R$)", "adicional", "valorAdicionalDiaria", "decimal")}
        </Linha>
      </Grupo>

      <Grupo>
        <Text variant="muted">TOLERÂNCIAS</Text>
        <Linha>
          {campo("De entrada (min)", "toleranciaEntrada", "toleranciaEntradaMinutos")}
          {campo("De alteração de faixa (min)", "toleranciaFaixa", "toleranciaAlteracaoFaixaMinutos")}
        </Linha>
      </Grupo>

      <Cartao>
        <Text variant="muted">SIMULAR</Text>
        <Topo>
          <Button type="button" variant="secondary" aria-label="Menos 1 minuto" onClick={() => setMinutos((atual) => Math.max(0, atual - 1))}>
            −
          </Button>
          <Text>
            {Math.floor(minutos / 60)}h{String(minutos % 60).padStart(2, "0")} de permanência
          </Text>
          <Button type="button" variant="secondary" aria-label="Mais 1 minuto" onClick={() => setMinutos((atual) => atual + 1)}>
            +
          </Button>
        </Topo>
        <Topo>
          <Text variant="muted">{estimativa.tipo === "valor" ? estimativa.explicacao : "Sem valor para essa permanência"}</Text>
          <Text variant="heading">{estimativa.tipo === "valor" ? formatBRL(estimativa.valor) : "—"}</Text>
        </Topo>
      </Cartao>

      <Rodape>
        {Object.keys(erros).length > 0 && <ErrorBanner role="alert">Revise os campos destacados.</ErrorBanner>}
        {salvar.isError && <ErrorBanner role="alert">{salvar.error.message}</ErrorBanner>}
        <Button type="button" disabled={salvar.isPending || salvar.isSuccess} onClick={enviar}>
          {salvar.isPending ? "Salvando…" : "Salvar tabela"}
        </Button>
      </Rodape>
    </>
  );
}

export function PassoPrecos() {
  const router = useRouter();
  const tabela = useTemTabela();

  return (
    <Moldura
      passo={3}
      voltarPara="/implantacao?passo=regras"
      titulo="Sua primeira tabela de preços"
      apoio="Vale todos os dias e para todas as categorias. Horários por dia e convênios você ajusta depois em Mais › Preços."
    >
      {tabela.data && (
        <Cartao>
          <Text>Você já tem uma tabela de preços. Pode cadastrar outra aqui ou seguir sem cadastrar.</Text>
          <Button type="button" variant="secondary" onClick={() => router.push(PROXIMO)}>
            Já tenho tabela, continuar
          </Button>
        </Cartao>
      )}
      <Formulario />
    </Moldura>
  );
}
