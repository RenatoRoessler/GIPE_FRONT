import { redirect } from "next/navigation";

// O mensalista entra pela tela de login do sistema; o endereço antigo continua valendo para links e para a guarda.
export default async function Page({ searchParams }: { searchParams: Promise<{ senha?: string }> }) {
  const { senha } = await searchParams;
  redirect(senha === "redefinida" ? "/login?tipo=mensalista&senha=redefinida" : "/login?tipo=mensalista");
}
