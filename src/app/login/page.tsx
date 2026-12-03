import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginUnico } from "@/components/auth/LoginUnico";

export const metadata: Metadata = {
  title: "Entrar — Murel",
};

export default function LoginPage() {
  return (
    <Suspense>
      <LoginUnico />
    </Suspense>
  );
}
