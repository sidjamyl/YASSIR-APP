import type { Metadata } from "next";
import { Providers } from "./providers";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { branding } from "@/lib/branding";


export const metadata: Metadata = {
  title: `${branding.companyShortName} | ${branding.appName}`,
  description: `Plateforme ${branding.companyName} de gestion des formations et des compétences.`,
};


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body>
        <Providers>{children}</Providers>
        <Toaster />
      </body>
    </html>
  );
}
