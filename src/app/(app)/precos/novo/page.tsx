import { Suspense } from "react";
import { PrecoWizard } from "@/components/precos/PrecoWizard";

export default function NovoPrecoPage() {
  return (
    // useSearchParams (?copiarDe=) exige Suspense.
    <Suspense fallback={null}>
      <PrecoWizard />
    </Suspense>
  );
}
