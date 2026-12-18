import { PERFIL_USUARIO, type PerfilUsuario } from "@/types/usuario";

export const AREA = {
  Inicio: "inicio",
  // Entrada e saída de veículos fazem parte do pátio.
  Patio: "patio",
  // Balcão: a home de quem opera o portão no celular (Caixa e Manobrista); é a primeira aba da barra inferior deles.
  Balcao: "balcao",
  // Abrir e fechar caixa, caixa atual, turnos, passagem de turno e movimentos.
  Caixa: "caixa",
  CaixaSangria: "caixa.sangria",
  CaixaHistorico: "caixa.historico",
  Precos: "precos",
  Mensalistas: "mensalistas",
  // Empresas com convênio com o estacionamento: consulta e cadastro de conveniadas.
  Conveniadas: "conveniadas",
  // Faturas da conveniada: junta as saídas em aberto, acompanha, registra pagamento e cancela.
  Faturas: "faturas",
  NotasFiscais: "notas-fiscais",
  // Fluxo de caixa, lançamentos e categorias de receita e despesa.
  Financeiro: "financeiro",
  Empresa: "empresa",
  // Regras da empresa para o dia a dia, como os dados obrigatórios na entrada de veículos.
  Configuracoes: "configuracoes",
  Recebimento: "recebimento",
  // Primeiro acesso guiado do estacionamento.
  Implantacao: "implantacao",
  Usuarios: "usuarios",
  // Cadastro dos quadros de chaves do pátio; escolher o gancho na entrada de veículos faz parte do pátio.
  QuadroChaves: "quadros-chaves",
  // Carimbo do ticket de entrada pela empresa conveniada, lendo o QR Code do cliente.
  Carimbo: "carimbo",
  // Veículos carimbados pela conveniada que ainda estão no pátio dos estacionamentos com convênio.
  PatioConveniada: "patio-conveniada",
  // Trocar o status de um serviço (lava-rápido) e ver os serviços de um veículo; vale dentro do ticket do Pátio. O menu e as
  // rotas de Serviços usam `ServicosFila` e `ServicosCatalogoConsulta`.
  Servicos: "servicos",
  // Fila de serviços (lava-rápido), no menu de Operação: quem executa os serviços dos veículos no pátio.
  ServicosFila: "servicos.fila",
  // Abrir o catálogo de serviços, no menu de Configurações (a mesma regra de quem o mantém: Administrador e Gerente).
  ServicosCatalogoConsulta: "servicos.catalogo.consulta",
  // Cadastrar, editar e inativar serviços do catálogo.
  ServicosCatalogo: "servicos.catalogo",
  // Acrescentar serviços a um veículo no pátio e cancelar os que o cliente desistiu.
  ServicosPatio: "servicos.patio",
} as const;
export type Area = (typeof AREA)[keyof typeof AREA];

// Permissão por módulo (tela de permissões): quando existir, substitui a regra padrão da área.
export type PermissoesPorModulo = Partial<Record<Area, readonly PerfilUsuario[]>>;

const { Administrador, Gerente, Caixa, Manobrista, Financeiro, Lavador, AdministradorConveniada, GerenteConveniada, UsuarioConveniada } =
  PERFIL_USUARIO;

// Regra padrão por perfil, igual à do back-end. Perfis fora da lista não acessam a área.
// Provisório (não consta no levantamento do back): A consulta de Mensalistas segue Administrador e Gerente.
export const PERMISSOES_PADRAO: Record<Area, readonly PerfilUsuario[]> = {
  // Início é a Visão Geral (/dashboard): faturamento, pátio e pendências. Só o Administrador a vê por padrão; a permissão por módulo
  // pode liberá-la a outros perfis. Quem não a acessa abre na primeira tela que pode usar (ver `telaInicial`).
  [AREA.Inicio]: [Administrador],
  [AREA.Patio]: [Administrador, Gerente, Caixa, Manobrista],
  [AREA.Balcao]: [Caixa, Manobrista],
  [AREA.Caixa]: [Administrador, Gerente, Caixa, Manobrista],
  [AREA.CaixaSangria]: [Administrador, Gerente, Caixa],
  [AREA.CaixaHistorico]: [Administrador, Gerente],
  [AREA.Precos]: [Administrador, Gerente],
  [AREA.Mensalistas]: [Administrador, Gerente],
  [AREA.Conveniadas]: [Administrador],
  [AREA.Faturas]: [Administrador, Gerente, Financeiro],
  [AREA.NotasFiscais]: [Administrador, Gerente, Financeiro],
  [AREA.Financeiro]: [Administrador, Gerente, Financeiro],
  [AREA.Empresa]: [Administrador],
  [AREA.Configuracoes]: [Administrador, Gerente],
  [AREA.Recebimento]: [Administrador],
  [AREA.Implantacao]: [Administrador],
  [AREA.Usuarios]: [Administrador],
  [AREA.QuadroChaves]: [Administrador, Gerente],
  [AREA.Carimbo]: [AdministradorConveniada, GerenteConveniada, UsuarioConveniada],
  [AREA.PatioConveniada]: [AdministradorConveniada, GerenteConveniada, UsuarioConveniada],
  [AREA.Servicos]: [Administrador, Gerente, Caixa, Manobrista, Lavador],
  [AREA.ServicosFila]: [Caixa, Manobrista, Lavador],
  [AREA.ServicosCatalogoConsulta]: [Administrador, Gerente],
  [AREA.ServicosCatalogo]: [Administrador, Gerente],
  [AREA.ServicosPatio]: [Administrador, Gerente, Caixa, Manobrista],
};

// Sem perfil conhecido, nenhuma área: sobram só as rotas fora das áreas (a troca da própria senha e o sair).
export function podeAcessar(perfil: PerfilUsuario | null | undefined, area: Area, overrides?: PermissoesPorModulo): boolean {
  if (perfil === null || perfil === undefined) {
    return false;
  }
  const perfis = overrides?.[area] ?? PERMISSOES_PADRAO[area];
  return perfis.includes(perfil);
}

// Prefixos de rota que pertencem a uma área. Rota fora da lista não é restrita por área.
const AREA_POR_ROTA: readonly (readonly [string, Area])[] = [
  ["/dashboard", AREA.Inicio],
  ["/implantacao", AREA.Implantacao],
  ["/patio", AREA.Patio],
  ["/balcao", AREA.Balcao],
  ["/conferencia-patio", AREA.Patio],
  ["/caixa", AREA.Caixa],
  // Histórico de caixas fechados e extrato: só Administrador e Gerente, ao contrário do restante do caixa.
  ["/caixa/historico", AREA.CaixaHistorico],
  ["/precos", AREA.Precos],
  ["/mensalistas", AREA.Mensalistas],
  ["/empresas-conveniadas", AREA.Conveniadas],
  ["/faturas", AREA.Faturas],
  ["/notas-fiscais", AREA.NotasFiscais],
  ["/financeiro", AREA.Financeiro],
  ["/minha-empresa", AREA.Empresa],
  ["/configuracoes", AREA.Configuracoes],
  ["/usuarios", AREA.Usuarios],
  ["/quadros-chaves", AREA.QuadroChaves],
  ["/carimbo", AREA.Carimbo],
  ["/patio-conveniada", AREA.PatioConveniada],
  ["/servicos", AREA.ServicosFila],
  ["/servicos/catalogo", AREA.ServicosCatalogoConsulta],
];

// Rotas da área logada abertas a qualquer usuário autenticado.
export const ROTAS_SEM_AREA = ["/acesso-negado", "/usuario"] as const;

// O prefixo mais longo vence: /caixa/historico é do histórico, não do caixa.
const ROTAS_POR_ESPECIFICIDADE = [...AREA_POR_ROTA].sort((a, b) => b[0].length - a[0].length);

export function areaDaRota(pathname: string): Area | null {
  const encontrada = ROTAS_POR_ESPECIFICIDADE.find(([prefixo]) => pathname === prefixo || pathname.startsWith(`${prefixo}/`));
  return encontrada ? encontrada[1] : null;
}
