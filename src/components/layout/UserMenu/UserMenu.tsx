"use client";

import { useEffect, useRef, useState } from "react";
import { useOnboardingTour } from "@/components/onboarding";
import { Toast } from "@/components/ui/Toast";
import { AlterarSenhaModal } from "@/components/usuarios/AlterarSenhaModal";
import { useCurrentUser } from "@/contexts/CurrentUserContext";
import { useThemeMode } from "@/contexts/ThemeModeContext";
import { useToast } from "@/hooks/useToast";
import { useLogout } from "@/hooks/useLogout";
import { iniciais } from "@/lib/iniciais";
import { usePwaInstall } from "@/hooks/usePwaInstall";
import {
  Avatar,
  Divider,
  Dropdown,
  DropdownItemButton,
  InstallButton,
  InstallHint,
  LogoutButton,
  Wrapper,
} from "./UserMenu.styles";

export function UserMenu() {
  const { user } = useCurrentUser();
  const [isOpen, setIsOpen] = useState(false);
  const [alterandoSenha, setAlterandoSenha] = useState(false);
  const { toast, showToast, dismissToast } = useToast();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const logout = useLogout();
  const { canInstall, showIosHint, install } = usePwaInstall();
  const { abrirTour } = useOnboardingTour();
  const { mode, toggleThemeMode } = useThemeMode();

  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(event: MouseEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  function handleLogout() {
    setIsOpen(false);
    logout();
  }

  return (
    <Wrapper ref={wrapperRef}>
      <Avatar
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label="Menu do usuário"
      >
        {user ? iniciais(user.name) : ""}
      </Avatar>
      {isOpen && (
        <Dropdown role="menu">
          <DropdownItemButton
            type="button"
            role="menuitem"
            onClick={() => {
              setIsOpen(false);
              setAlterandoSenha(true);
            }}
          >
            Alterar senha
          </DropdownItemButton>
          <DropdownItemButton
            type="button"
            role="menuitem"
            aria-haspopup="dialog"
            onClick={() => {
              setIsOpen(false);
              abrirTour();
            }}
          >
            Repetir tour
          </DropdownItemButton>
          {/* No celular o botão de tema sai do cabeçalho: mora aqui. */}
          <DropdownItemButton
            type="button"
            role="menuitem"
            onClick={() => {
              setIsOpen(false);
              toggleThemeMode();
            }}
          >
            {mode === "dark" ? "Tema claro" : "Tema escuro"}
          </DropdownItemButton>
          {canInstall && (
            <InstallButton
              type="button"
              role="menuitem"
              onClick={() => {
                setIsOpen(false);
                void install();
              }}
            >
              Instalar aplicativo
            </InstallButton>
          )}
          {!canInstall && showIosHint && (
            <InstallHint>Para instalar: toque em Compartilhar e depois em &ldquo;Adicionar à Tela de Início&rdquo;.</InstallHint>
          )}
          <Divider />
          <LogoutButton type="button" role="menuitem" onClick={handleLogout}>
            Sair
          </LogoutButton>
        </Dropdown>
      )}
      {alterandoSenha && <AlterarSenhaModal onClose={() => setAlterandoSenha(false)} onSuccess={showToast} />}
      {toast && <Toast message={toast.message} variant={toast.variant} onDismiss={dismissToast} />}
    </Wrapper>
  );
}
