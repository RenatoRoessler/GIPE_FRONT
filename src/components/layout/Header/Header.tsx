"use client";

import { useRef } from "react";
import { FaixaPortao } from "@/components/layout/FaixaPortao";
import { InstallPwaButton } from "@/components/layout/InstallPwaButton";
import { Logo, type LogoHandle } from "@/components/ui/Logo";
import { Text } from "@/components/ui/Text";
import { useCurrentUser } from "@/contexts/CurrentUserContext";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { AREA, podeAcessar } from "@/lib/permissoes";
import { useThemeMode } from "@/contexts/ThemeModeContext";
import { useTheme } from "styled-components";
import { UserMenu } from "@/components/layout/UserMenu";
import { BuscaIcon, MoonIcon, SunIcon } from "./ThemeIcons";
import {
  Bar,
  BrandLink,
  EndGroup,
  Skeleton,
  ThemeToggleButton,
  Welcome,
} from "./Header.styles";

export interface HeaderProps {
  // Abre a paleta de comandos (Ctrl+K). Sem ela, o botão de busca não aparece.
  onAbrirBusca?: () => void;
}

export function Header({ onAbrirBusca }: HeaderProps = {}) {
  const { user, isLoading } = useCurrentUser();
  const { mode, toggleThemeMode } = useThemeMode();
  const logoRef = useRef<LogoHandle>(null);
  const theme = useTheme();
  // A faixa do portão só existe nas telas grandes (onde há o menu lateral) e para quem acessa o Pátio.
  const telaGrande = useMediaQuery(`(min-width: ${theme.breakpoints.lg})`);
  const comFaixa = telaGrande && podeAcessar(user?.perfil, AREA.Patio);

  return (
    <Bar>
      {/* O logo anima ao abrir o sistema. Hover e foco param a animação; durante ela, o clique (ou toque) só para,
          sem navegar. Parado, o link leva ao início como sempre. */}
      <BrandLink
        href="/"
        aria-label="Murel — ir para o início"
        onPointerEnter={(evento) => {
          if (evento.pointerType === "mouse") logoRef.current?.parar();
        }}
        onFocus={() => logoRef.current?.parar()}
        onClick={(evento) => {
          if (logoRef.current?.parar()) evento.preventDefault();
        }}
      >
        <Logo ref={logoRef} animated pararAoInteragir={false} align="start" size={28} />
      </BrandLink>
      {comFaixa && <FaixaPortao />}
      <EndGroup>
        <Welcome $oculto={comFaixa}>
          {isLoading ? (
            <Skeleton />
          ) : (
            <Text variant="muted" as="span">
              Olá, {user?.name}
            </Text>
          )}
        </Welcome>
        <InstallPwaButton variant="icon" />
        {onAbrirBusca && (
          <ThemeToggleButton type="button" onClick={onAbrirBusca} aria-label="Buscar ou ir para (Ctrl+K)" title="Buscar ou ir para (Ctrl+K)">
            <BuscaIcon />
          </ThemeToggleButton>
        )}
        <ThemeToggleButton
          type="button"
          onClick={toggleThemeMode}
          aria-label={mode === "dark" ? "Mudar para tema claro" : "Mudar para tema escuro"}
          title={mode === "dark" ? "Tema claro" : "Tema escuro"}
        >
          {mode === "dark" ? <SunIcon /> : <MoonIcon />}
        </ThemeToggleButton>
        <UserMenu />
      </EndGroup>
    </Bar>
  );
}
