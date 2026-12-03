import { notFound } from "next/navigation";
import { TextoTela } from "@/components/area-mensalista/contratos";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  return <TextoTela id={id} />;
}
