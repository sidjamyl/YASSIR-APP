"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import Link from "next/link";
import { Loader2, ArrowLeft, Mail } from "lucide-react";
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
      // 1. Check if the user exists first
      const checkData = await authApi.checkUser(email);

      if (!checkData.exists) {
        toast.error("Aucun compte n'est associÃ© Ã  cette adresse email");
        setIsLoading(false);
        return;
      }

      if (checkData.exists && !checkData.active) {
        toast.error("Ce compte a Ã©tÃ© dÃ©sactivÃ©. Veuillez contacter un administrateur.");
        setIsLoading(false);
        return;
      }

      // 2. If user exists, send password reset email via NextAuth
      await signIn("email", {
        email,
        redirect: false,
        callbackUrl: "/dashboard",
      });

      // Reset form and show success message
      setEmail("");
      setEmailSent(true);
      toast.success("Un lien de rÃ©initialisation a Ã©tÃ© envoyÃ© Ã  votre adresse email");
    } catch (error) {
      console.error("Error in password reset flow:", error);
      toast.error("L'envoi du lien de rÃ©initialisation a Ã©chouÃ©. VÃ©rifiez votre connexion internet et rÃ©essayez.");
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
              {emailSent ? "VÃ©rifiez votre email" : "Mot de passe oubliÃ©"}
            </CardTitle>
            <CardDescription>
              {emailSent 
                ? "Si un compte existe avec cette adresse, vous recevrez un lien de rÃ©initialisation." 
                : "Entrez votre adresse email pour recevoir un lien de rÃ©initialisation."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!emailSent ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="votre.email@exemple.com"
                      className="pl-10"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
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
                    "Envoyer le lien"
                  )}
                </Button>
              </form>
            ) : (
              <div className="space-y-4 py-4">
                <div className="rounded-lg bg-[var(--brand-surface)] p-4">
                  <p className="text-sm text-center">
                    Si un compte existe avec cette adresse email, vous recevrez un lien de rÃ©initialisation de mot de passe.
                    <br /><br />
                    VÃ©rifiez votre boÃ®te de rÃ©ception et vos spams.
                  </p>
                </div>
                <Button 
                  className="w-full" 
                  onClick={() => setEmailSent(false)}
                  variant="outline"
                >
                  Retour
                </Button>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex flex-col space-y-2 text-center text-sm">
            <div className="flex justify-center">
              <Link 
                href="/login" 
                className="flex items-center text-sm text-muted-foreground hover:text-primary"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Retour à la connexion
              </Link>
            </div>
            <p className="text-muted-foreground">{getBrandCopyright()}</p>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}

