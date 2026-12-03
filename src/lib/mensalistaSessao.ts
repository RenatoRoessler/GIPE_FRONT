// Sessão do app do mensalista, separada da sessão interna (nunca usa o cookie `gipe_token`).
// accessToken: só nesta aba. refreshToken: no aparelho, apenas com "manter conectado".
const ACCESS_KEY = "murel-mensalista-acesso";
const REFRESH_KEY = "murel-mensalista-aparelho";

function ler(armazenamento: () => Storage, chave: string): string | null {
  try {
    return armazenamento().getItem(chave);
  } catch {
    return null;
  }
}

function gravar(armazenamento: () => Storage, chave: string, valor: string | null): void {
  try {
    if (valor) armazenamento().setItem(chave, valor);
    else armazenamento().removeItem(chave);
  } catch {
    // Navegação privada ou armazenamento bloqueado: a sessão só não persiste.
  }
}

export const lerAccessToken = () => ler(() => sessionStorage, ACCESS_KEY);
export const lerRefreshToken = () => ler(() => localStorage, REFRESH_KEY);
export const temSessao = () => Boolean(lerAccessToken() || lerRefreshToken());

export function salvarSessao(accessToken: string, refreshToken: string | null): void {
  gravar(() => sessionStorage, ACCESS_KEY, accessToken);
  gravar(() => localStorage, REFRESH_KEY, refreshToken);
}

export function limparSessao(): void {
  gravar(() => sessionStorage, ACCESS_KEY, null);
  gravar(() => localStorage, REFRESH_KEY, null);
}
