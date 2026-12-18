import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import StyledComponentsRegistry from "@/lib/registry";
import { ServiceWorkerRegister } from "@/components/layout/ServiceWorkerRegister";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Murel — Seu pátio sob controle",
  description: "Controle de entrada, saída e caixa de estacionamentos, valets e lava-rápidos.",
  applicationName: "Murel",
  appleWebApp: { capable: true, title: "Murel", statusBarStyle: "default" },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon.png", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  // Barra do navegador na cor do fundo de cada tema (asfalto no escuro, giz no claro).
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F4F1E8" },
    { media: "(prefers-color-scheme: dark)", color: "#0E1729" },
  ],
  // Necessário para env(safe-area-inset-*) valer no iOS: a barra inferior usa o recuo da barra de gestos.
  viewportFit: "cover",
  // O zoom por pinça fica liberado (quem tem baixa visão precisa ampliar); o toque duplo não dá zoom (ver `touch-action` no tema).
  initialScale: 1,
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // A CSP leva um nonce por requisição (ver src/proxy.ts); só páginas renderizadas a cada requisição o recebem.
  await connection();

  return (
    <html lang="pt-BR" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body>
        <StyledComponentsRegistry>{children}</StyledComponentsRegistry>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
