import { SVGAttributes } from "react";
import type { NavIconId } from "@/lib/nav";

type IconProps = SVGAttributes<SVGSVGElement>;

// Ícones do menu (pórtico do computador, barra inferior e painel do celular): os do protótipo aprovado, em traço de 2,4.
function IconBase(props: IconProps) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    />
  );
}

// Dashboard: quatro painéis, dois maiores e dois menores.
function DashboardIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="4" y="4" width="7" height="9" rx="1.5" />
      <rect x="13" y="4" width="7" height="5" rx="1.5" />
      <rect x="4" y="15" width="7" height="5" rx="1.5" />
      <rect x="13" y="11" width="7" height="9" rx="1.5" />
    </IconBase>
  );
}

function PricingIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M12 3v18M16 7.5c-.6-1.2-2-2-4-2-2.4 0-4 1.2-4 3s1.6 2.6 4 3 4 1.2 4 3-1.6 3-4 3c-2 0-3.4-.8-4-2" />
    </IconBase>
  );
}

function UsersIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.5a6.5 6.5 0 0 1 3.5 5.5" />
    </IconBase>
  );
}

// Entrada: seta entrando por uma porta.
function VehicleInIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M3 12h11M10 8l4 4-4 4" />
      <path d="M14 5h5a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-5" />
    </IconBase>
  );
}

function MembersIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 10h18M7 15h4" />
    </IconBase>
  );
}

// Saída: seta saindo por uma porta.
function VehicleOutIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M21 12H10M17 8l4 4-4 4" />
      <path d="M10 5H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h5" />
    </IconBase>
  );
}

// Estacionamento: a letra P num quadrado.
function YardIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M10 16V8h3a2.5 2.5 0 0 1 0 5h-3" />
    </IconBase>
  );
}

function CashierIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.5" />
    </IconBase>
  );
}

// Nota fiscal: folha com a dobra no canto e duas linhas de texto.
function InvoiceIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h6" />
    </IconBase>
  );
}

// Faturas: folha com linhas e uma moeda no canto.
function BillIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5M13 3l4 4v2M13 3v4h4M8 11h5M8 15h3" />
      <circle cx="17" cy="17" r="4" />
      <path d="M17 15.5v3M15.8 17h2.4" />
    </IconBase>
  );
}

// Financeiro: eixo com colunas de entrada e saída e a linha do saldo.
function FinanceIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M4 4v16h16M8 16v-3M12 16V9M16 16v-5M7 8l4-3 4 3 4-3" />
    </IconBase>
  );
}

function CompanyIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M4 20V6l8-3v17M12 9h8v11M8 9v.01M8 13v.01M8 17v.01M16 13v.01M16 17v.01" />
    </IconBase>
  );
}

// Configurações: engrenagem.
function SettingsIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8" />
    </IconBase>
  );
}

// Quadro de chaves: argola com a haste e os dentes da chave.
function KeysIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <circle cx="8" cy="15" r="4" />
      <path d="M11 12l9-9M16 7l3 3M14 9l2 2" />
    </IconBase>
  );
}

// Empresas conveniadas: duas mãos que se encontram (convênio).
function AgreementIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M3 11l4-4 4 2 3-2 4 4M3 11v4l5 4 2-1M21 11v4l-5 4-2-1M10 18l-2-2M13 17l-2-2" />
    </IconBase>
  );
}

// Carimbo: cabo redondo, base larga e a marca deixada no papel.
function StampIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M9 4h6v6l2 3H7l2-3zM5 17h14v3H5z" />
    </IconBase>
  );
}

// Conferência: prancheta com a lista marcada.
function ChecklistIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M9 4h6a1 1 0 0 1 1 1v1H8V5a1 1 0 0 1 1-1zM8 6H6a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1h-2" />
      <path d="M8.5 13l2 2 4-4.5" />
    </IconBase>
  );
}

// Pátio da conveniada: o "P" do pátio com a marca do carimbo embaixo.
function StampedYardIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <rect x="4" y="3" width="16" height="13" rx="3" />
      <path d="M10 13V6h3a2 2 0 0 1 0 4h-3M5 20h14" />
    </IconBase>
  );
}

// Serviços (lava-rápido): uma gota com o brilho da água.
function ServicesIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z" />
      <path d="M9.5 15a2.5 2.5 0 0 0 2.5 2.5" />
    </IconBase>
  );
}

// Catálogo de serviços: uma lista com marcadores.
function CatalogIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M9 6h11M9 12h11M9 18h11" />
      <path d="M4 6h.01M4 12h.01M4 18h.01" />
    </IconBase>
  );
}

// Balcão: a cancela do portão, com a haste e as listras.
function CounterIcon(props: IconProps) {
  return (
    <IconBase {...props}>
      <path d="M4 20V7h3v13" />
      <path d="M7 10h13v3H7" />
      <path d="M12 10l2 3M16 10l2 3" />
    </IconBase>
  );
}

const ICONS: Record<NavIconId, (props: IconProps) => React.JSX.Element> = {
  dashboard: DashboardIcon,
  pricing: PricingIcon,
  users: UsersIcon,
  members: MembersIcon,
  vehicleIn: VehicleInIcon,
  vehicleOut: VehicleOutIcon,
  yard: YardIcon,
  cashier: CashierIcon,
  invoice: InvoiceIcon,
  finance: FinanceIcon,
  company: CompanyIcon,
  settings: SettingsIcon,
  keys: KeysIcon,
  agreement: AgreementIcon,
  stamp: StampIcon,
  checklist: ChecklistIcon,
  stampedYard: StampedYardIcon,
  bill: BillIcon,
  services: ServicesIcon,
  catalog: CatalogIcon,
  counter: CounterIcon,
};

export function NavIcon({ id, ...props }: { id: NavIconId } & IconProps) {
  const Icon = ICONS[id];
  return <Icon {...props} />;
}
