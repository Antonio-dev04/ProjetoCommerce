import type { Metadata } from "next";
import { Monoton, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { WorkspaceProvider } from "@/context/WorkspaceContext";
import { AppShell } from "@/components/AppShell";
import { AnalyticsTracker } from "@/components/AnalyticsTracker";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const monoton = Monoton({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ProjetoCommerce — Inteligência de Mercado, Fornecedores e Margem",
  description:
    "Descubra produtos em alta, encontre fornecedores verificados e calcule sua margem líquida real.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${plusJakartaSans.variable} ${monoton.variable}`}
    >
      <body>
        <WorkspaceProvider>
          <AnalyticsTracker />
          <AppShell>{children}</AppShell>
        </WorkspaceProvider>
      </body>
    </html>
  );
}
