"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { authApi } from "@/lib/api-utils";
import { BrandLogo } from "@/components/branding/brand-logo";
import { getBrandCopyright } from "@/lib/branding";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      await authApi.forgotPassword(email);

      setEmail("");
      setEmailSent(true);
      toast.success("Un lien de rÃ©initialisation a Ã©tÃ© envoyÃ© Ã  votre adresse email");
    } catch (error: any) {
      console.error("Error in password reset flow:", error);
      if (error.status === 404 && error.data?.error) {
        toast.error(error.data.error);
      } else {
        toast.error(error.data?.error || "Erreur lors de l'envoi de l'email");
      }
    } finally {
      setIsLoading(false);
    }
  };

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
            <CardTitle className="text-2xl font-bold text-primary">
              {emailSent ? "VÃ©rifiez votre boÃ®te email" : "Mot de passe oubliÃ© ?"}
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              {emailSent
                ? "Un lien de rÃ©initialisation a Ã©tÃ© envoyÃ© Ã  votre adresse email"
                : "Entrez votre adresse email pour recevoir un lien de rÃ©initialisation"}
            </CardDescription>
          </CardHeader>

          {emailSent ? (
            <CardContent className="text-center">
              <div className="flex justify-center mb-6">
                <div className="bg-primary/10 p-4 rounded-full">
                  <div className="h-12 w-12 text-primary flex items-center justify-center">
                    âœ‰ï¸
                  </div>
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
          ) : (
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Adresse Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="exemple@email.com"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Envoi en cours...
                    </>
                  ) : (
                    "Envoyer le lien de rÃ©initialisation"
                  )}
                </Button>
              </form>
            </CardContent>
          )}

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

