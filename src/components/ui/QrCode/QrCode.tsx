"use client";

import { QRCodeSVG } from "qrcode.react";
import { Frame } from "./QrCode.styles";

export interface QrCodeProps {
  value: string;
  label: string;
  size?: number;
  // Correção de erro: "M" serve ao QR curto do ticket; códigos longos (Pix) ganham densidade menor com "L".
  level?: "L" | "M" | "Q" | "H";
  // Contorno de confirmação (ex.: ticket já pago).
  destaque?: boolean;
}

// Contraste máximo (preto sobre branco) mesmo no tema escuro: é o que garante a leitura pelo celular.
export function QrCode({ value, label, size = 160, level = "M", destaque = false }: QrCodeProps) {
  return (
    <Frame $destaque={destaque} data-destaque={destaque ? "true" : undefined}>
      <QRCodeSVG value={value} size={size} level={level} marginSize={4} bgColor="#FFFFFF" fgColor="#000000" role="img" aria-label={label} />
    </Frame>
  );
}
