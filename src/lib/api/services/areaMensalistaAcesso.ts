import { lerRefreshToken, limparSessao, salvarSessao } from "@/lib/mensalistaSessao";
import { normalizeDocumento } from "@/lib/documento";
import type { AcessoPeloLink, ContaMensalista, SessaoRespondida } from "@/types/areaMensalista";
import { apiMensalista, apiPublica } from "../clientMensalista";
import { fromAcesso, fromConta, fromSessao } from "./areaMensalista.mapper";

const BASE = "/mensalista-area";

function guardar(data: unknown, manterConectado: boolean): SessaoRespondida {
  const sessao = fromSessao(data);
  limparSessao();
  if (sessao.autenticado && sessao.accessToken) {
    salvarSessao(sessao.accessToken, manterConectado ? sessao.refreshToken : null);
  }
  return sessao;
}

export async function entrar(documento: string, senha: string, manterConectado: boolean): Promise<SessaoRespondida> {
  const { data } = await apiPublica.post<unknown>(`${BASE}/login`, { documento: normalizeDocumento(documento), senha, manterConectado });
  return guardar(data, manterConectado);
}

export async function consultarAcesso(token: string): Promise<AcessoPeloLink> {
  const { data } = await apiPublica.get<unknown>(`${BASE}/acesso`, { params: { token } });
  return fromAcesso(data);
}

export async function criarSenha(token: string, senha: string): Promise<SessaoRespondida> {
  const { data } = await apiPublica.post<unknown>(`${BASE}/acesso/criar-senha`, { token, senha, manterConectado: true });
  return guardar(data, true);
}

export async function esqueciSenha(documento: string): Promise<void> {
  await apiPublica.post(`${BASE}/senha/esqueci`, { documento: normalizeDocumento(documento) });
}

export async function redefinirSenha(token: string, senha: string): Promise<void> {
  await apiPublica.post(`${BASE}/senha/redefinir`, { token, senha });
  limparSessao();
}

export async function trocarSenha(senhaAtual: string, novaSenha: string): Promise<void> {
  await apiMensalista.post(`${BASE}/senha/trocar`, { senhaAtual, novaSenha });
}

// A sessão local é apagada mesmo que o servidor não responda.
export async function sair(): Promise<void> {
  try {
    await apiMensalista.post(`${BASE}/sair`, { refreshToken: lerRefreshToken() ?? undefined });
  } finally {
    limparSessao();
  }
}

export async function consultarConta(): Promise<ContaMensalista> {
  const { data } = await apiMensalista.get<unknown>(`${BASE}/eu`);
  return fromConta(data);
}
