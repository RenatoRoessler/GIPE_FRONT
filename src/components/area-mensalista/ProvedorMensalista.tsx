"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { ThemeProvider } from "styled-components";
import { createQueryClient } from "@/lib/queryClient";
import { lightTheme } from "@/styles/theme";
import { Coluna, Fundo } from "./Area.styles";

// Tema claro fixo e cache próprio, separado do cache das telas de gestão.
export function ProvedorMensalista({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createQueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={lightTheme}>
        <Fundo>
          <Coluna>{children}</Coluna>
        </Fundo>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
