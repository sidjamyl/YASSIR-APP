"use client";

import Link from "next/link";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Mail, MailCheck } from "lucide-react";
import { BrandLogo } from "@/components/branding/brand-logo";
import { getBrandCopyright } from "@/lib/branding";

export default function VerifyRequest() {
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
            <CardTitle className="text-2xl font-bold text-primary">VÃ©rifiez votre boÃ®te email</CardTitle>
            <CardDescription className="text-muted-foreground">
              Un lien de connexion a Ã©tÃ© envoyÃ© Ã  votre adresse email
            </CardDescription>
          </CardHeader>
          
          <CardContent className="text-center">
            <div className="flex justify-center mb-6">
              <div className="bg-primary/10 p-4 rounded-full">
                <MailCheck className="h-12 w-12 text-primary" />
              </div>
            </div>
            
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Nous avons envoyÃ© un email contenant un lien pour rÃ©initialiser votre mot de passe.
              </p>
              
              <div className="bg-[var(--brand-surface)] p-4 rounded-lg border border-[var(--brand-border)]">
                <p className="text-sm text-[var(--brand-ink)]">
                  L'email peut prendre quelques minutes pour arriver. VÃ©rifiez Ã©galement votre dossier de spam si vous ne le trouvez pas.
                </p>
              </div>
            </div>
          </CardContent>
          
          <CardFooter className="flex flex-col space-y-4">
            <Link 
              href="/login" 
              className="text-sm text-primary hover:underline flex items-center"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Retour Ã  la page de connexion
            </Link>
            <p className="text-muted-foreground text-sm text-center">{getBrandCopyright()}</p>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}

