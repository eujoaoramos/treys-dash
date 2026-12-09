import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dashboard de Performance",
  description: "Dashboard de métricas de Meta Ads por cliente",
};

// viewportFit "cover" libera as áreas seguras do iPhone (barra de baixo/notch),
// que o layout do portal respeita com env(safe-area-inset-*).
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
