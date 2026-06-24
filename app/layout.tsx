import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "IA Talk — Pratique inglês e entrevistas com IA",
  description:
    "Converse por voz com um avatar de IA, simule entrevistas de emprego em inglês e receba feedback detalhado. Tema escuro, estilo Meet/Teams.",
};

export const viewport: Viewport = {
  themeColor: "#0a0a0f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}
