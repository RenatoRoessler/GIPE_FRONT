"use client";

import { ListError } from "@/components/mensalistas/ListError";
import { EmptyState } from "@/components/mensalistas/Mensalistas.styles";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { Text } from "@/components/ui/Text";
import { formatBRL } from "@/lib/money";
import type { NotaFiscal } from "@/types/notaFiscal";
import { NotaCard } from "../NotaCard";
import { ordenarNotas, possivelDuplicada, resumirNotas, textoResumo, type TipoLista } from "../notas";
import { Conteudo, Dica, Grade, Resumo } from "../Notas.styles";

const SKELETON_CARDS = 6;

export interface NotasListProps {
  tipo: TipoLista;
  // Parte do resultado de `useQuery` de que a lista precisa.
  data: NotaFiscal[] | undefined;
  isPending: boolean;
  isError: boolean;
  error: Error | null;
  isFetching: boolean;
  onRetry: () => void;
  // Notas que passam na busca e no filtro; vazio com `data` cheio é "nada encontrado".
  visiveis: NotaFiscal[];
  // Há busca ou filtro ativo.
  filtrando: boolean;
  onLimparFiltros: () => void;
  hoje: Date;
  onLancar: (nota: NotaFiscal) => void;
  onDetalhes: (nota: NotaFiscal) => void;
  onEditar: (nota: NotaFiscal) => void;
}

export function NotasList({ tipo, data, isPending, isError, error, isFetching, onRetry, visiveis, filtrando, onLimparFiltros, hoje, onLancar, onDetalhes, onEditar }: NotasListProps) {
  const rotuloLista = tipo === "pendentes" ? "as notas pendentes" : "as notas lançadas";

  if (isError && error) {
    return <ListError error={error} what={rotuloLista} onRetry={onRetry} retrying={isFetching} />;
  }

  if (isPending || !data) {
    return (
      <Grade role="status" aria-label="Carregando notas">
        {Array.from({ length: SKELETON_CARDS }, (_, index) => (
          <Skeleton key={index} height="188px" />
        ))}
      </Grade>
    );
  }

  if (data.length === 0 && !filtrando) {
    return (
      <EmptyState>
        <Text variant="muted">{tipo === "pendentes" ? "Tudo em dia" : "Nenhuma nota lançada neste período"}</Text>
        <Dica>{tipo === "pendentes" ? "Não há notas aguardando lançamento." : "Escolha outro período."}</Dica>
      </EmptyState>
    );
  }

  if (visiveis.length === 0) {
    return (
      <EmptyState>
        <Text variant="muted">Nada encontrado</Text>
        <Dica>Confira a busca ou limpe os filtros.</Dica>
        <Button type="button" variant="secondary" onClick={onLimparFiltros}>
          Limpar filtros
        </Button>
      </EmptyState>
    );
  }

  const notas = ordenarNotas(visiveis, tipo);
  const resumo = resumirNotas(notas);

  return (
    <Conteudo>
      <Resumo role="status">
        <strong>{formatBRL(resumo.total)}</strong>
        <span>
          {textoResumo(resumo, tipo)}
          {tipo === "pendentes" ? ", mais antigas primeiro" : ""}
        </span>
      </Resumo>
      <Grade $refreshing={isFetching}>
        {notas.map((nota, indice) => (
          <NotaCard
            key={nota.notaFiscalId ?? `sem-id-${indice}`}
            nota={nota}
            tipo={tipo}
            hoje={hoje}
            duplicada={tipo === "pendentes" && possivelDuplicada(nota, data)}
            onLancar={onLancar}
            onDetalhes={onDetalhes}
            onEditar={onEditar}
          />
        ))}
      </Grade>
    </Conteudo>
  );
}
