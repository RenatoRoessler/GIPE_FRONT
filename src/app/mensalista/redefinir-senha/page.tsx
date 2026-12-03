import { SenhaPeloLinkTela } from "@/components/area-mensalista/acesso";

// [A CONFIRMAR] com o backend o endereço usado no e-mail.
export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string | string[] }> }) {
  const { t } = await searchParams;
  return <SenhaPeloLinkTela token={(Array.isArray(t) ? t[0] : t) ?? ""} />;
}
