"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { Text } from "@/components/ui/Text";
import { Toast } from "@/components/ui/Toast";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { useToast } from "@/hooks/useToast";
import type { CategoriaFormValues, FinanceiroCategoria, Lancamento } from "@/types/financeiro";
import { CancelarLancamentoDialog } from "../CancelarLancamentoDialog";
import { CategoriaModal } from "../CategoriaModal";
import { CategoriasLista } from "../CategoriasLista";
import { FluxoCaixa } from "../FluxoCaixa";
import { Header, Page } from "../Financeiro.styles";
import { LancamentoDetalhe } from "../LancamentoDetalhe";
import { LancamentoModal } from "../LancamentoModal";
import { LancamentosLista } from "../LancamentosLista";
import { ABAS, financeiroUrl, parseAba, type AbaId } from "../url";

// Janela aberta por cima da página. Sem `id`/`categoria`, é cadastro; com eles, edição ou detalhe.
export type ModalFinanceiro =
  | { kind: "lancamento"; id?: number }
  | { kind: "detalhe"; id: number }
  | { kind: "cancelar"; lancamento: Lancamento }
  | { kind: "categoria"; categoria?: FinanceiroCategoria }
  | null;

export function FinanceiroPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isMobile = useIsMobile();
  const aba = parseAba(searchParams.get("aba"));
  const [modal, setModal] = useState<ModalFinanceiro>(null);
  // Categoria criada por cima do lançamento: o lançamento continua aberto e a escolhe ao salvar.
  const [criandoCategoria, setCriandoCategoria] = useState(false);
  const [categoriaCriada, setCategoriaCriada] = useState<CategoriaFormValues | undefined>();
  const { toast, showToast, dismissToast } = useToast();

  function changeAba(proxima: string) {
    // Cada aba tem os próprios filtros e a própria paginação: ao trocar, eles voltam ao padrão.
    router.replace(financeiroUrl(proxima as AbaId), { scroll: false });
  }

  return (
    <Page>
      <Header>
        <Text variant="heading" as="h1">
          Financeiro
        </Text>
        {aba === "categorias" ? (
          <Button type="button" onClick={() => setModal({ kind: "categoria" })}>
            Nova categoria
          </Button>
        ) : (
          <Button type="button" onClick={() => setModal({ kind: "lancamento" })}>
            Novo lançamento
          </Button>
        )}
      </Header>
      {/* No celular as três abas dividem a largura (segmentada, sem quebra de linha): nenhuma fica cortada na borda. */}
      <Tabs tabs={[...ABAS]} value={aba} onChange={changeAba} aria-label="Seções do financeiro" variant={isMobile ? "segmentada" : "linha"}>
        {aba === "categorias" ? (
          <CategoriasLista onNova={() => setModal({ kind: "categoria" })} onEditar={(categoria) => setModal({ kind: "categoria", categoria })} />
        ) : aba === "lancamentos" ? (
          <LancamentosLista
            onVerDetalhe={(lancamento) => setModal({ kind: "detalhe", id: lancamento.financeiroLancamentoId })}
            onEditar={(lancamento) => setModal({ kind: "lancamento", id: lancamento.financeiroLancamentoId })}
            onCancelar={(lancamento) => setModal({ kind: "cancelar", lancamento })}
            onCriarCategoria={() => {
              changeAba("categorias");
              setModal({ kind: "categoria" });
            }}
          />
        ) : (
          <FluxoCaixa />
        )}
      </Tabs>
      {modal?.kind === "detalhe" && (
        <LancamentoDetalhe
          id={modal.id}
          onClose={() => setModal(null)}
          onEditar={(lancamento) => setModal({ kind: "lancamento", id: lancamento.financeiroLancamentoId })}
          onCancelar={(lancamento) => setModal({ kind: "cancelar", lancamento })}
        />
      )}
      {modal?.kind === "lancamento" && (
        <LancamentoModal
          id={modal.id}
          onClose={() => {
            setModal(null);
            setCategoriaCriada(undefined);
          }}
          onSuccess={showToast}
          onCancelar={(lancamento) => setModal({ kind: "cancelar", lancamento })}
          onCriarCategoria={() => setCriandoCategoria(true)}
          categoriaCriada={categoriaCriada}
        />
      )}
      {criandoCategoria && (
        <CategoriaModal onClose={() => setCriandoCategoria(false)} onSuccess={showToast} onCriada={setCategoriaCriada} />
      )}
      {modal?.kind === "cancelar" && <CancelarLancamentoDialog lancamento={modal.lancamento} onClose={() => setModal(null)} onSuccess={showToast} />}
      {modal?.kind === "categoria" && <CategoriaModal categoria={modal.categoria} onClose={() => setModal(null)} onSuccess={showToast} />}
      {toast && <Toast message={toast.message} variant={toast.variant} onDismiss={dismissToast} />}
    </Page>
  );
}
