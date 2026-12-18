import type { Metadata } from "next";
import { BalcaoPage } from "@/components/balcao/BalcaoPage";

export const metadata: Metadata = {
  title: "Balcão — Murel",
};

export default function Page() {
  return <BalcaoPage />;
}
