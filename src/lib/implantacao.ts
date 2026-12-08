// Marcas do primeiro acesso guiado, só nesta sessão do navegador: um novo acesso volta a oferecer o fluxo.
const ADIADO = "implantacao:adiado";
const CONECTANDO = "implantacao:conectando";
const NOTA = "implantacao:nota";

function ler(chave: string): boolean {
  try {
    return window.sessionStorage.getItem(chave) === "1";
  } catch {
    return false;
  }
}

function gravar(chave: string, ligado: boolean) {
  try {
    if (ligado) window.sessionStorage.setItem(chave, "1");
    else window.sessionStorage.removeItem(chave);
  } catch {
    // Sem armazenamento, o fluxo só não lembra da escolha.
  }
}

export const implantacaoAdiada = () => ler(ADIADO);
export const adiarImplantacao = () => gravar(ADIADO, true);
export const notaFiscalConfigurada = () => ler(NOTA);
export const marcarNotaFiscalConfigurada = () => gravar(NOTA, true);
export const marcarConexaoDaImplantacao = (ligado: boolean) => gravar(CONECTANDO, ligado);

// A autorização do provedor volta na raiz ou em Configurações; se partiu daqui, o resultado é mostrado no passo 4.
export function retornoParaImplantacao(search: string): string | null {
  const parametros = new URLSearchParams(search);
  if (!parametros.has("recebimento") || !ler(CONECTANDO)) return null;
  parametros.set("passo", "pagamento");
  return `/implantacao?${parametros.toString()}`;
}
