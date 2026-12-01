import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// A Content-Security-Policy é montada a cada requisição no proxy (src/proxy.ts), pois leva um nonce.
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  // A câmera é usada pelo leitor de placa e de QR.
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  compiler: {
    styledComponents: true,
  },
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Entrada e Saída de veículos abrem um modal pelo menu e não têm mais página própria: os endereços antigos
  // (favoritos, atalhos do app instalado) levam ao Início. Temporário (307) para o destino poder mudar.
  // Só em desenvolvimento: o front local usa a mesma API de produção, passando por aqui para evitar o CORS.
  async rewrites() {
    if (!isDev || !process.env.NEXT_PUBLIC_API_URL) return [];
    return [{ source: "/api-proxy/:path*", destination: `${process.env.NEXT_PUBLIC_API_URL}/:path*` }];
  },
  async redirects() {
    return [
      { source: "/veiculos/entrada", destination: "/dashboard", permanent: false },
      { source: "/veiculos/saida", destination: "/dashboard", permanent: false },
    ];
  },
};

export default nextConfig;
