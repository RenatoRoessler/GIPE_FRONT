import axios, { isAxiosError, type InternalAxiosRequestConfig } from "axios";
import { limparSessao, lerAccessToken, lerRefreshToken, salvarSessao } from "@/lib/mensalistaSessao";
import { env, DEV_API_PROXY_PATH } from "./env";
import { normalizeError } from "./errors";

// Cliente próprio do app do mensalista: o `api` anexa o token interno e, em 401, leva ao login de gestão.
const baseURL = env.APP_ENV === "dev" && typeof window !== "undefined" ? DEV_API_PROXY_PATH : env.API_URL;
const config = { baseURL, timeout: env.TIMEOUT_MS, headers: { Accept: "application/json" } };

export const LOGIN_MENSALISTA = "/mensalista/login";
export const EVENTO_SESSAO_ENCERRADA = "murel-mensalista-sessao-encerrada";

export const apiMensalista = axios.create(config);
// Sem interceptadores: usado nas chamadas públicas e na própria renovação.
export const apiPublica = axios.create(config);

apiPublica.interceptors.response.use(
  (response) => response,
  (error: unknown) => Promise.reject(normalizeError(error)),
);

apiMensalista.interceptors.request.use((request) => {
  const token = lerAccessToken();
  if (token) request.headers.set("Authorization", `Bearer ${token}`);
  return request;
});

let renovacao: Promise<boolean> | null = null;

async function trocarToken(usado: string | null): Promise<boolean> {
  // Outra aba pode ter renovado enquanto esperávamos o lock: o refreshToken gira e reutilizar o antigo derruba tudo.
  const atual = lerAccessToken();
  if (atual && atual !== usado) return true;
  const refreshToken = lerRefreshToken();
  if (!refreshToken) return false;
  try {
    const { data } = await apiPublica.post<{ accessToken?: string; refreshToken?: string }>("/mensalista-area/refresh", { refreshToken });
    if (!data?.accessToken) return false;
    salvarSessao(data.accessToken, data.refreshToken ?? null);
    return true;
  } catch (error) {
    // Falha de rede ou do servidor não encerra a sessão.
    const { kind } = normalizeError(error);
    if (kind === "network" || kind === "timeout" || kind === "server" || kind === "rate_limited") throw error;
    return false;
  }
}

// Uma renovação por vez, nesta aba (promessa compartilhada) e entre abas (navigator.locks).
function renovar(usado: string | null): Promise<boolean> {
  renovacao ??= (async () => {
    const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
    return locks ? await locks.request("murel-mensalista-refresh", () => trocarToken(usado)) : await trocarToken(usado);
  })().finally(() => {
    renovacao = null;
  });
  return renovacao;
}

type Repetivel = InternalAxiosRequestConfig & { repetida?: boolean };

apiMensalista.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (isAxiosError(error) && error.response?.status === 401 && error.config) {
      const request = error.config as Repetivel;
      if (!request.repetida) {
        const usado = String(request.headers.Authorization ?? "").replace("Bearer ", "") || null;
        const renovada = await renovar(usado).catch((falha: unknown) => {
          throw normalizeError(falha);
        });
        if (renovada) {
          request.repetida = true;
          return apiMensalista(request);
        }
      }
      limparSessao();
      if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENTO_SESSAO_ENCERRADA));
    }
    throw normalizeError(error);
  },
);
