import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME } from "@/lib/auth";
import { gerarNonce, montarCsp, origemDaApi } from "@/lib/csp";
import { areaDaRota, podeAcessar } from "@/lib/permissoes";
import { destinoLegadoDeServicos } from "@/lib/servicosRotas";
import { parseSession } from "@/lib/session";

// Únicas rotas acessíveis sem login: a adesão, o fluxo de acesso (login, recuperação de senha e primeiro acesso), o comprovante e o
// recibo do cliente (abertos pelo QR), a consulta do ticket pela placa (aberta pelo QR do cartaz) e o contrato do mensalista (aceite
// pelo link do e-mail) e o app do mensalista (/mensalista), que tem sessão própria, conferida pela API.
const PUBLIC_PATHS = ["/adesao", "/login", "/recuperar-senha", "/alterar-senha", "/primeiro-acesso", "/comprovante", "/recibo", "/ticket", "/contrato", "/mensalista"];

function isPublicPath(pathname: string) {
  return PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

// Segue para a página com a CSP desta requisição. O Next lê o nonce do cabeçalho da requisição e o aplica aos próprios scripts.
function seguirComCsp(request: NextRequest) {
  const nonce = gerarNonce();
  const csp = montarCsp({ nonce, apiOrigin: origemDaApi(process.env.NEXT_PUBLIC_API_URL), isDev: process.env.NODE_ENV !== "production" });

  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;

  if (!token) {
    return isPublicPath(pathname) ? seguirComCsp(request) : NextResponse.redirect(new URL("/login", request.url));
  }

  // Só barra a área que o perfil não pode abrir; a assinatura do token é validada pelo back em cada chamada.
  // Token ilegível ou sem role conhecida vale como perfil nulo, que só acessa o início.
  const perfil = parseSession(token)?.perfil;

  // Endereços antigos de Serviços (tela única com abas): quem só vê o catálogo vai a ele em vez de cair no acesso negado.
  const destinoDeServicos = destinoLegadoDeServicos(perfil, pathname, request.nextUrl.searchParams);
  if (destinoDeServicos) {
    return NextResponse.redirect(new URL(destinoDeServicos, request.url));
  }

  const area = areaDaRota(pathname);
  if (area && !podeAcessar(perfil, area)) {
    return NextResponse.redirect(new URL("/acesso-negado", request.url));
  }

  return seguirComCsp(request);
}

export const config = {
  // Todas as rotas, exceto o proxy da API em desenvolvimento (/api-proxy), arquivos estáticos e os arquivos do PWA (manifest, service worker, ícones, favicon e página
  // offline) e do OCR da placa (public/ocr) e dos documentos legais da adesão (public/legal), que o navegador busca sem cookie.
  matcher: ["/((?!api-proxy|_next/static|_next/image|icons|favicon.ico|icon.png|icon.svg|ocr|legal|manifest.webmanifest|sw.js|offline.html).*)"],
};
