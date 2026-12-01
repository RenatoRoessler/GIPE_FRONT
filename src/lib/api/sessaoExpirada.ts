import type { AxiosError } from "axios";
import { clearToken, getToken } from "@/lib/auth";

export const DESTINO_SESSAO_EXPIRADA = "/login?sessao=expirada";

let redirecionando = false;

// Um 401 numa chamada feita com o token da sessão (e não com um token avulso, como o do primeiro acesso, nem sem token,
// como o login) significa que a sessão venceu: encerra-a e leva ao login com um aviso. O redirecionamento completo
// também descarta o cache de dados da sessão anterior.
export function tratarSessaoExpirada(error: AxiosError): void {
  if (typeof window === "undefined" || redirecionando || error.response?.status !== 401) return;

  const token = getToken();
  if (!token || error.config?.headers?.Authorization !== `Bearer ${token}`) return;

  redirecionando = true;
  clearToken();
  window.location.replace(DESTINO_SESSAO_EXPIRADA);
}

// Só para os testes: o estado do módulo vive enquanto a página não recarrega.
export function reiniciarSessaoExpirada(): void {
  redirecionando = false;
}
