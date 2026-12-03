import { notFound } from "next/navigation";
import { ComprovanteTela } from "@/components/area-mensalista/contratos";

export default async function Page({ params }: { params: Promise<{ id: string; placa: string }> }) {
  const { id, placa } = await params;
  if (!/^[0-9]+$/.test(id) || !/^[A-Za-z0-9-]{7,8}$/.test(placa)) notFound();
  return <ComprovanteTela id={Number(id)} placa={placa} />;
}
