// Política de segurança de conteúdo (CSP). O script só roda com o nonce da requisição (ou se for carregado por um script que
// o tem, via 'strict-dynamic'): um HTML injetado por XSS não consegue executar JavaScript, e com isso não lê o token da sessão.

export function gerarNonce(): string {
  return btoa(crypto.randomUUID());
}

export function montarCsp({ nonce, apiOrigin, isDev }: { nonce: string; apiOrigin: string; isDev: boolean }): string {
  return [
    "default-src 'self'",
    // 'wasm-unsafe-eval' é do leitor de placa (ONNX); 'unsafe-eval' só em desenvolvimento (o React o usa para depurar).
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ""}`,
    // styled-components injeta <style> em tempo de execução, daí o 'unsafe-inline' em estilo.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    // A API e o ViaCEP são as únicas origens externas consultadas pelo navegador.
    `connect-src 'self' ${apiOrigin} https://viacep.com.br${isDev ? " ws: http:" : ""}`.replace(/\s+/g, " ").trim(),
    "worker-src 'self' blob:",
    "media-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

export function origemDaApi(url: string | undefined): string {
  try {
    return url ? new URL(url).origin : "";
  } catch {
    return "";
  }
}
