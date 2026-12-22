"use client";

import { useEffect } from "react";
import { ToastAction, ToastVariant, ToastWrapper } from "./Toast.styles";

export interface ToastProps {
  message: string;
  variant?: ToastVariant;
  onDismiss: () => void;
  duration?: number;
  // Ação opcional no aviso (ex.: "Desfazer"); fechar o aviso depois dela fica por conta de quem chama.
  actionLabel?: string;
  onAction?: () => void;
}

export function Toast({
  message,
  variant = "success",
  onDismiss,
  duration = 2000,
  actionLabel,
  onAction,
}: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, duration);
    return () => clearTimeout(timer);
  }, [onDismiss, duration]);

  return (
    <ToastWrapper role="status" $variant={variant}>
      {message}
      {actionLabel && onAction && (
        <ToastAction type="button" onClick={onAction}>
          {actionLabel}
        </ToastAction>
      )}
    </ToastWrapper>
  );
}
