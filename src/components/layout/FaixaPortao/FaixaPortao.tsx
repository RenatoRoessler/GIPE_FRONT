"use client";

import { useCaixaAberto } from "@/components/caixa/useCaixa";
import { useVagasPatio } from "@/components/patio/useVagasPatio";
import { useTecladoCampo } from "@/components/teclado";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentUser } from "@/contexts/CurrentUserContext";
import { AREA, podeAcessar } from "@/lib/permissoes";
import { TECLADO_PLACA } from "@/lib/teclado/tipos";
import { Acoes, CampoPlaca, Estado, EstadoLink, Faixa } from "./FaixaPortao.styles";
import { usePortao } from "./usePortao";

// Texto das vagas: livres quando a empresa cadastrou as vagas; senão, só quantos veículos estão no pátio.
export function resumoVagas(ocupados: number, vagas: { moto: number; carro: number } | null): string {
  if (vagas) {
    const livres = Math.max(0, vagas.moto + vagas.carro - ocupados);
    return `${livres} ${livres === 1 ? "vaga livre" : "vagas livres"}`;
  }
  return `${ocupados} no pátio`;
}

// Placa, Entrada e Saída sempre à mão, e o estado do dia (vagas e caixa). Só para quem acessa o Pátio, nas telas grandes.
// Enter com a placa de um veículo que está no pátio leva à saída dele; com outra placa, à entrada já preenchida.
export function FaixaPortao() {
  const { user } = useCurrentUser();
  const { placa, mudarPlaca, invalida, entrada, saida, enviar, patio } = usePortao();
  const vagas = useVagasPatio();
  const veCaixa = podeAcessar(user?.perfil, AREA.Caixa);
  const caixa = useCaixaAberto({ enabled: veCaixa });
  // Tablet em tela grande também é aparelho de toque: lá a placa usa o teclado do Murel, e não o do sistema.
  const tecladoProps = useTecladoCampo(TECLADO_PLACA);

  return (
    <Faixa>
      <Acoes onSubmit={enviar} role="search" aria-label="Placa do veículo">
        <CampoPlaca
          type="text"
          value={placa}
          onChange={(evento) => mudarPlaca(evento.target.value)}
          placeholder="Placa"
          aria-label="Placa"
          aria-invalid={invalida}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={8}
          {...tecladoProps}
        />
        {/* Botão padrão do formulário: o Enter decide entre entrada e saída; o botão Entrada abre sempre a entrada. */}
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
        <Button type="button" size="md" data-tour-id="entrada" onClick={entrada}>
          Entrada
        </Button>
        <Button type="button" variant="secondary" size="md" data-tour-id="saida" onClick={saida}>
          Saída
        </Button>
      </Acoes>
      <Estado aria-label="Estado do dia">
        {patio.data && <StatusBadge tone={vagas ? "success" : "neutral"}>{resumoVagas(patio.data.length, vagas)}</StatusBadge>}
        {veCaixa && !caixa.carregando && !caixa.erro && (
          <EstadoLink href="/caixa" aria-label={caixa.aberto ? "Caixa aberto, abrir o caixa" : "Caixa fechado, abrir o caixa"}>
            <StatusBadge tone={caixa.aberto ? "success" : "warn"}>{caixa.aberto ? "Caixa aberto" : "Caixa fechado"}</StatusBadge>
          </EstadoLink>
        )}
      </Estado>
    </Faixa>
  );
}
