"use client";

import { useCaixaAberto } from "@/components/caixa/useCaixa";
import { MEDIA_TOQUE, useTecladoCampo } from "@/components/teclado/useTecladoCampo";
import { usePortao } from "@/components/layout/FaixaPortao/usePortao";
import { PatioCard } from "@/components/patio/PatioView/PatioCard";
import { resumoVagas } from "@/components/layout/FaixaPortao/FaixaPortao";
import { hrefDoTicket } from "@/components/patio/patioUrl";
import { useVagasPatio } from "@/components/patio/useVagasPatio";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentUser } from "@/contexts/CurrentUserContext";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { AREA, podeAcessar } from "@/lib/permissoes";
import { TECLADO_PLACA } from "@/lib/teclado/tipos";
import type { PatioFiltros } from "@/types/patio";
import {
  Acoes,
  BotaoGrande,
  Cabecalho,
  CampoPlaca,
  Coluna,
  Erro,
  Grade,
  Indicador,
  IndicadorLink,
  IndicadorRotulo,
  IndicadorValor,
  Indicadores,
  Lista,
  Pagina,
  Portao,
  Rotulo,
  Subtitulo,
  Titulo,
  TituloSecao,
  Vazio,
  VerTodos,
} from "./BalcaoPage.styles";

// Quantos veículos a lista mostra: o resto está no Pátio.
export const BALCAO_LIMITE = 8;

const SEM_FILTROS: PatioFiltros = { busca: "", tipo: "todos", categoria: "todas" };

// Home de quem opera o portão (Caixa e Manobrista): a placa e a entrada/saída em destaque, o estado do dia e o pátio
// ao vivo, com quem está há mais tempo primeiro. Os mesmos botões e a mesma regra da faixa do portão no cabeçalho.
export function BalcaoPage() {
  const { user } = useCurrentUser();
  const { placa, mudarPlaca, invalida, entrada, saida, enviar, patio } = usePortao();
  const vagas = useVagasPatio();
  const veCaixa = podeAcessar(user?.perfil, AREA.Caixa);
  const caixa = useCaixaAberto({ enabled: veCaixa });
  // No celular a placa usa o teclado do Murel (que abre ao tocar no campo); focar sozinho o abriria por cima da tela inteira.
  const toque = useMediaQuery(MEDIA_TOQUE);
  const tecladoProps = useTecladoCampo(TECLADO_PLACA);

  const veiculos = patio.data ?? [];
  const maisAntigos = [...veiculos].sort((a, b) => b.minutosPermanencia - a.minutosPermanencia || a.placa.localeCompare(b.placa, "pt-BR")).slice(0, BALCAO_LIMITE);

  return (
    <Pagina>
      <Cabecalho>
        <Titulo>Balcão</Titulo>
        <Subtitulo>Digite a placa para dar entrada ou saída.</Subtitulo>
      </Cabecalho>
      <Grade>
        <Coluna aria-label="Portão">
          <Portao onSubmit={enviar}>
            <Rotulo htmlFor="balcao-placa">Placa</Rotulo>
            <CampoPlaca
              id="balcao-placa"
              type="text"
              value={placa}
              onChange={(evento) => mudarPlaca(evento.target.value)}
              placeholder="Ex.: ABC1D23"
              aria-invalid={invalida}
              aria-describedby={invalida ? "balcao-placa-erro" : undefined}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={8}
              autoFocus={!toque}
              {...tecladoProps}
            />
            {invalida && <Erro id="balcao-placa-erro">Informe a placa completa, com 7 caracteres.</Erro>}
            <Acoes>
              {/* Botão padrão do formulário: o Enter decide entre entrada e saída; o botão Entrada abre sempre a entrada. */}
              <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
              <BotaoGrande type="button" onClick={entrada}>
                Entrada
              </BotaoGrande>
              <BotaoGrande type="button" variant="secondary" onClick={saida}>
                Saída
              </BotaoGrande>
            </Acoes>
          </Portao>
          <Indicadores>
            <Indicador>
              <IndicadorRotulo>Vagas</IndicadorRotulo>
              <IndicadorValor>{patio.data ? resumoVagas(veiculos.length, vagas) : "—"}</IndicadorValor>
            </Indicador>
            {veCaixa && (
              <IndicadorLink href="/caixa">
                <IndicadorRotulo>Caixa</IndicadorRotulo>
                <IndicadorValor>
                  {caixa.carregando || caixa.erro ? "—" : <StatusBadge tone={caixa.aberto ? "success" : "warn"}>{caixa.aberto ? "Aberto" : "Fechado"}</StatusBadge>}
                </IndicadorValor>
              </IndicadorLink>
            )}
          </Indicadores>
        </Coluna>
        <Coluna aria-label="Pátio agora">
          <TituloSecao>{patio.data ? `No pátio · ${veiculos.length}` : "No pátio"}</TituloSecao>
          {patio.isPending ? (
            <div role="status" aria-label="Carregando o pátio">
              <Lista>
                {Array.from({ length: 4 }, (_, indice) => (
                  <li key={indice}>
                    <Skeleton height="104px" radius="14px" />
                  </li>
                ))}
              </Lista>
            </div>
          ) : patio.isError && !patio.data ? (
            <ErrorBanner role="alert">Não foi possível carregar o pátio. Atualize a página para tentar de novo.</ErrorBanner>
          ) : maisAntigos.length === 0 ? (
            <Vazio>Nenhum veículo no pátio agora.</Vazio>
          ) : (
            <>
              <Subtitulo>Há mais tempo primeiro.</Subtitulo>
              <Lista aria-label="Veículos no pátio">
                {maisAntigos.map((veiculo) => (
                  <li key={veiculo.patioId}>
                    <PatioCard veiculo={veiculo} href={hrefDoTicket(veiculo.patioId, SEM_FILTROS)} />
                  </li>
                ))}
              </Lista>
              <VerTodos href="/patio">{veiculos.length > BALCAO_LIMITE ? `Ver todos os ${veiculos.length} no Pátio` : "Abrir o Pátio"}</VerTodos>
            </>
          )}
        </Coluna>
      </Grade>
    </Pagina>
  );
}
