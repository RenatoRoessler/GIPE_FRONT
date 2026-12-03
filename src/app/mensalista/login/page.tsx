import { LoginTela } from "@/components/area-mensalista/acesso";

export default async function Page({ searchParams }: { searchParams: Promise<{ senha?: string }> }) {
  const { senha } = await searchParams;
  return <LoginTela aviso={senha === "redefinida" ? "Senha redefinida. Entre com a nova senha." : undefined} />;
}
