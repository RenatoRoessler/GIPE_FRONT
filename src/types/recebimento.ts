export const PROVEDOR = { MercadoPago: 1, PagBank: 2 } as const;

export type Provedor = (typeof PROVEDOR)[keyof typeof PROVEDOR];

export interface ConexaoRecebimento {
  conectado: boolean;
  // Provedores que o servidor tem configurados.
  provedoresDisponiveis: Provedor[];
}
