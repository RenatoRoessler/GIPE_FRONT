import type { ReactNode } from "react";
import { AreaAutenticada } from "@/components/area-mensalista/AreaAutenticada";

export default function AutenticadoLayout({ children }: { children: ReactNode }) {
  return <AreaAutenticada>{children}</AreaAutenticada>;
}
