"use client";

// Último recurso: substitui o layout raiz, então não há tema nem styled-components; por isso os estilos são mínimos e inline.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="pt-BR">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, padding: "48px 16px", display: "flex", justifyContent: "center" }}>
        <div role="alert" style={{ maxWidth: 480 }}>
          <h1 style={{ fontSize: 22, margin: "0 0 8px" }}>Algo deu errado</h1>
          <p style={{ margin: "0 0 16px", color: "#555" }}>Não foi possível carregar o sistema. Tente novamente.</p>
          <button type="button" onClick={() => retry()} style={{ minHeight: 44, padding: "0 20px", fontSize: 16, cursor: "pointer" }}>
            Tentar novamente
          </button>
        </div>
      </body>
    </html>
  );
}
