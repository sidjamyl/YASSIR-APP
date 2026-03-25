"use client";

import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";
import { BrandLogo } from "@/components/branding/brand-logo";
import { getBrandCopyright } from "@/lib/branding";

const errorMessages: Record<string, string> = {
  Configuration: "Un problÃ¨me de configuration du serveur est survenu.",
  AccessDenied: "L'accÃ¨s Ã  cette ressource vous a Ã©tÃ© refusÃ©.",
  Verification: "Le lien de vÃ©rification a expirÃ© ou a dÃ©jÃ  Ã©tÃ© utilisÃ©.",
  Default: "Une erreur s'est produite lors de l'authentification."
};

export default function AuthErrorComponent() {
  const searchParams = useSearchParams();
  const error = searchParams.get("error") || "Default";
  const errorMessage = errorMessages[error] || errorMessages.Default;

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[var(--brand-surface)] to-[var(--brand-surface-alt)] p-4">
      <div className="w-full max-w-md">
        <Card className="border-none shadow-xl">
          <CardHeader className="space-y-4 text-center">
            <div className="flex justify-center mb-6">
              <div className="relative h-24 w-60">
                <BrandLogo fill priority className="object-contain" />
              </div>
            </div>
            <CardTitle className="text-2xl font-bold text-destructive">Erreur d'authentification</CardTitle>
            <CardDescription className="text-muted-foreground">
              Un problÃ¨me est survenu lors de l'authentification
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <div className="flex justify-center mb-6">
              <div className="bg-destructive/10 p-4 rounded-full">
                <AlertTriangle className="h-12 w-12 text-destructive" />
              </div>
            </div>
            <div className="bg-destructive/10 p-4 rounded-lg">
              <p className="text-sm text-destructive">{errorMessage}</p>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col space-y-4">
            <Link href="/login">
              <Button className="w-full">Retour Ã  la page de connexion</Button>
            </Link>
            <p className="text-muted-foreground text-sm text-center">{getBrandCopyright()}</p>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}

