"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Header, Page } from "@/components/mensalistas/Mensalistas.styles";
import { Chips } from "@/components/ui/Chips";
import { FiltroPeriodo } from "@/components/ui/FiltroPeriodo";
import { Input } from "@/components/ui/Input";
import { Tabs } from "@/components/ui/Tabs";
import { Text } from "@/components/ui/Text";
import { Toast, type ToastVariant } from "@/components/ui/Toast";
import { mesAtual } from "@/lib/periodoNotas";
import type { LancamentoPayload, NotaFiscal, PeriodoNotas } from "@/types/notaFiscal";
import { ABAS, abaUrl, parseAba, type AbaId } from "../aba";
import { DesfazerLancamentoModal } from "../DesfazerLancamentoModal";
import { DetalheNotaModal } from "../DetalheNotaModal";
import { LancamentoModal, type ModoLancamento } from "../LancamentoModal";
import {
  FILTROS_LANCADAS,
  FILTROS_PENDENTES,
  filtrarLancadas,
  filtrarPendentes,
  periodoDoFiltro,
  possivelDuplicada,
  type FiltroLancadas,
  type FiltroPendentes,
} from "../notas";
import { Conteudo, ContagemAba, Filtros } from "../Notas.styles";
import { NotasList } from "../NotasList";
import { useDescartarNota, useEditarLancamento, useDesfazerLancamento, useNotasLancadas, useNotasPendentes, useRestaurarNota } from "../useNotas";

type Dialogo = { tipo: "lancar" | "editar" | "detalhe" | "desfazer"; nota: NotaFiscal } | null;
type Aviso = { id: number; message: string; variant: ToastVariant; actionLabel?: string; onAction?: () => void };

const DURACAO_AVISO_COM_ACAO = 7000;

// Os dados atuais da nota, no formato do formulário: é o que o "Desfazer" de uma edição reenvia.
function payloadDaNota(nota: NotaFiscal): LancamentoPayload {
  return {
    numero: nota.numeroNfse ?? "",
    dataEmissao: (nota.dataEmissaoNfse ?? nota.dataLancamento ?? "").slice(0, 10),
    nome: nota.nome ?? "",
    documento: nota.documento ?? "",
    codigoVerificacao: nota.codigoVerificacao ?? "",
    chaveAcesso: nota.chaveAcesso ?? "",
    pdf: null,
  };
}

export function NotasFiscaisPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const aba = parseAba(searchParams.get("aba"));
  const [hoje] = useState(() => new Date());

  const [busca, setBusca] = useState("");
  const [filtroPendentes, setFiltroPendentes] = useState<FiltroPendentes>("todas");
  const [filtroLancadas, setFiltroLancadas] = useState<FiltroLancadas>("mes");
  const [periodoEscolhido, setPeriodoEscolhido] = useState<PeriodoNotas>(() => mesAtual(new Date()));
  const [dialogo, setDialogo] = useState<Dialogo>(null);
  const [aviso, setAviso] = useState<Aviso | null>(null);

  const periodo: PeriodoNotas = filtroLancadas === "periodo" ? periodoEscolhido : periodoDoFiltro(filtroLancadas, hoje);
  const pendentes = useNotasPendentes();
  const lancadas = useNotasLancadas(periodo);

  const descartar = useDescartarNota();
  const restaurar = useRestaurarNota();
  const desfazer = useDesfazerLancamento();
  const editar = useEditarLancamento();

  function mostrar(message: string, opcoes: Partial<Omit<Aviso, "id" | "message">> = {}) {
    setAviso({ id: Date.now(), message, variant: "success", ...opcoes });
  }

  function falhou(error: unknown) {
    mostrar(error instanceof Error ? error.message : "Não foi possível concluir a ação.", { variant: "error" });
  }

  function changeAba(next: string) {
    setBusca("");
    router.replace(abaUrl(next as AbaId), { scroll: false });
  }

  function limparFiltros() {
    setBusca("");
    setFiltroPendentes("todas");
  }

  function aoSalvar(nota: NotaFiscal, modo: ModoLancamento, dados: LancamentoPayload) {
    const id = nota.notaFiscalId;
    setDialogo(null);
    if (id === null) return;
    if (modo === "lancar") {
      mostrar(`Nota nº ${dados.numero.trim()} lançada`, {
        actionLabel: "Desfazer",
        onAction: () =>
          desfazer.mutate(
            { id, motivo: "Desfeito logo após o lançamento" },
            { onSuccess: () => mostrar("Ação desfeita"), onError: falhou },
          ),
      });
      return;
    }
    const anterior = payloadDaNota(nota);
    mostrar("Alterações salvas", {
      actionLabel: "Desfazer",
      onAction: () => editar.mutate({ id, dados: anterior }, { onSuccess: () => mostrar("Ação desfeita"), onError: falhou }),
    });
  }

  function aoDescartar(nota: NotaFiscal) {
    const id = nota.notaFiscalId;
    if (id === null) return;
    descartar.mutate(id, {
      onSuccess: () => {
        setDialogo(null);
        mostrar("Pedido descartado", {
          actionLabel: "Desfazer",
          onAction: () => restaurar.mutate(id, { onSuccess: () => mostrar("Ação desfeita"), onError: falhou }),
        });
      },
      onError: falhou,
    });
  }

  const todasPendentes = pendentes.data ?? [];
  const visiveisPendentes = pendentes.data ? filtrarPendentes(pendentes.data, filtroPendentes, busca, hoje) : [];
  const visiveisLancadas = lancadas.data ? filtrarLancadas(lancadas.data, busca) : [];
  const duplicada = (nota: NotaFiscal) => aba === "pendentes" && possivelDuplicada(nota, todasPendentes);

  const contagem = { pendentes: pendentes.data?.length, lancadas: lancadas.data?.length };
  const abas = ABAS.map((item) => ({
    ...item,
    label: (
      <>
        {item.label}
        {contagem[item.id] !== undefined && <ContagemAba>{contagem[item.id]}</ContagemAba>}
      </>
    ),
    ariaLabel: contagem[item.id] !== undefined ? `${item.label}, ${contagem[item.id]}` : item.label,
  }));

  const eLancadas = aba === "lancadas";
  const filtrando = busca.trim() !== "" || (!eLancadas && filtroPendentes !== "todas");
  const consulta = eLancadas ? lancadas : pendentes;

  return (
    <Page>
      <Header>
        <Text variant="heading" as="h1">
          Notas Fiscais
        </Text>
      </Header>
      <Tabs tabs={abas} value={aba} onChange={changeAba} aria-label="Seções de notas fiscais">
        <Conteudo>
          <Filtros>
            <Input label="Buscar nota" type="search" value={busca} onChange={(event) => setBusca(event.target.value)} placeholder="Buscar placa, cliente, documento ou nº" autoComplete="off" />
            {eLancadas ? (
              <>
                <Chips options={FILTROS_LANCADAS} value={filtroLancadas} onChange={setFiltroLancadas} aria-label="Período das notas lançadas" />
                {filtroLancadas === "periodo" && <FiltroPeriodo periodo={periodoEscolhido} onAplicar={setPeriodoEscolhido} disabled={lancadas.isFetching && !lancadas.isError} />}
              </>
            ) : (
              <Chips options={FILTROS_PENDENTES} value={filtroPendentes} onChange={setFiltroPendentes} aria-label="Filtro das notas pendentes" />
            )}
          </Filtros>
          <NotasList
            tipo={aba}
            data={consulta.data}
            visiveis={eLancadas ? visiveisLancadas : visiveisPendentes}
            filtrando={filtrando}
            isPending={consulta.isPending}
            isError={consulta.isError}
            error={consulta.error}
            isFetching={consulta.isFetching}
            onRetry={() => void consulta.refetch()}
            onLimparFiltros={limparFiltros}
            hoje={hoje}
            onLancar={(nota) => setDialogo({ tipo: "lancar", nota })}
            onDetalhes={(nota) => setDialogo({ tipo: "detalhe", nota })}
            onEditar={(nota) => setDialogo({ tipo: "editar", nota })}
          />
        </Conteudo>
      </Tabs>

      {dialogo?.tipo === "detalhe" && (
        <DetalheNotaModal
          nota={dialogo.nota}
          duplicada={duplicada(dialogo.nota)}
          onClose={() => setDialogo(null)}
          onLancar={(nota) => setDialogo({ tipo: "lancar", nota })}
          onEditar={(nota) => setDialogo({ tipo: "editar", nota })}
          onDesfazer={(nota) => setDialogo({ tipo: "desfazer", nota })}
          onDescartar={aoDescartar}
        />
      )}
      {(dialogo?.tipo === "lancar" || dialogo?.tipo === "editar") && (
        <LancamentoModal nota={dialogo.nota} modo={dialogo.tipo} onClose={() => setDialogo(null)} onSalvo={(modo, dados) => aoSalvar(dialogo.nota, modo, dados)} />
      )}
      {dialogo?.tipo === "desfazer" && (
        <DesfazerLancamentoModal
          nota={dialogo.nota}
          onClose={() => setDialogo(null)}
          onDesfeito={() => {
            setDialogo(null);
            mostrar("Nota voltou para Pendentes");
          }}
        />
      )}
      {aviso && (
        <Toast
          key={aviso.id}
          message={aviso.message}
          variant={aviso.variant}
          duration={aviso.actionLabel ? DURACAO_AVISO_COM_ACAO : undefined}
          actionLabel={aviso.actionLabel}
          onAction={aviso.onAction ? () => { setAviso(null); aviso.onAction?.(); } : undefined}
          onDismiss={() => setAviso(null)}
        />
      )}
    </Page>
  );
}
