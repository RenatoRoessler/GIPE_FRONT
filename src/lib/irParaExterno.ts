// Sai do app para um endereço externo (autorização do provedor de pagamento).
export function irParaExterno(url: string) {
  window.location.assign(url);
}
