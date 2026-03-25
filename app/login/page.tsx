"use client";

import { FormEvent, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { 
  Card, 
  CardHeader, 
  CardTitle, 
  CardDescription, 
  CardContent, 
  CardFooter 
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Eye, EyeOff, Lock, Mail, ShieldCheck, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { authApi, authCheckRoles } from "@/lib/api-utils";
import { AvailableRole } from "@/lib/types";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { BrandLogo } from "@/components/branding/brand-logo";
import { getBrandCopyright } from "@/lib/branding";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  // Multi-role state
  const [step, setStep] = useState<"credentials" | "role-picker">("credentials");
  const [availableRoles, setAvailableRoles] = useState<AvailableRole[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState<string>("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      // Step 1: Check credentials and available roles
      const checkResult = await authCheckRoles(email, password);

      if (checkResult.hasMultipleRoles) {
        // Show role picker
        setAvailableRoles(checkResult.availableRoles);
        setSelectedRoleId(String(checkResult.availableRoles[0]?.droits_id || ""));
        setStep("role-picker");
        setIsLoading(false);
        return;
      }

      // Single role â€” sign in directly
      await performSignIn();
    } catch (error: any) {
      const msg = error?.data?.error || "L'adresse email ou le mot de passe est incorrect.";
      setError(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleRoleSelect(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedRoleId) return;
    setIsLoading(true);
    setError("");

    try {
      await performSignIn(Number(selectedRoleId));
    } catch (error) {
      setError("La connexion a Ã©chouÃ©. Veuillez rÃ©essayer.");
      toast.error("La connexion a Ã©chouÃ© en raison d'un problÃ¨me technique. Veuillez rÃ©essayer dans quelques instants.");
    } finally {
      setIsLoading(false);
    }
  }

  async function performSignIn(selectedDroitsId?: number) {
    const credentials: Record<string, string> = {
      email,
      password,
    };
    if (selectedDroitsId) {
      credentials.selectedDroitsId = String(selectedDroitsId);
    }

    const result = await signIn("credentials", {
      redirect: false,
      ...credentials,
    });

    if (result?.error) {
      setError("L'adresse email ou le mot de passe est incorrect.");
      toast.error("L'adresse email ou le mot de passe saisi est incorrect. VÃ©rifiez vos identifiants et rÃ©essayez.");
      return;
    }

    // RÃ©cupÃ©rer l'utilisateur connectÃ© pour savoir oÃ¹ le rediriger
    const session = await authApi.getSession();

    // VÃ©rifie si l'utilisateur est inactif
    if (session?.user?.actif === false) {
      setError("Votre compte est inactif. Veuillez contacter l'administrateur.");
      toast.error("Votre compte est inactif. Connexion impossible.");
      await signIn("credentials", { redirect: false, email: "", password: "" });
      return;
    }

    const activeDroitsId = selectedDroitsId || session?.user?.droits_id;
    if (activeDroitsId === 2) {
      router.push(`/passeport/${session.user.id}`);
    } else {
      router.push("/dashboard");
    }
    router.refresh();
  }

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
              {step === "credentials" ? "Connexion" : "Choisir un rÃ´le"}
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              {step === "credentials"
                ? "Connectez-vous Ã  votre compte pour accÃ©der Ã  la plateforme"
                : "Vous disposez de plusieurs rÃ´les. SÃ©lectionnez celui avec lequel vous souhaitez vous connecter."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <div className="p-3 mb-4 text-sm text-destructive bg-destructive/10 rounded-md">
                {error}
              </div>
            )}

            {step === "credentials" ? (
              <>
                <form onSubmit={handleSubmit} className="space-y-6">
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
                        autoComplete="email"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="password">Mot de passe</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
                        className="pl-10"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        autoComplete="current-password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-3 text-muted-foreground hover:text-foreground transition-colors"
                        tabIndex={-1}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  
                  <div className="flex items-center">
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="remember" 
                        checked={rememberMe}
                        onCheckedChange={(checked) => setRememberMe(checked === true)}
                      />
                      <Label htmlFor="remember" className="text-sm font-normal cursor-pointer">
                        Se souvenir de moi
                      </Label>
                    </div>
                  </div>
                  
                  <Button 
                    type="submit" 
                    className="w-full" 
                    disabled={isLoading}
                  >
                    {isLoading ? "VÃ©rification..." : "Se connecter"}
                  </Button>
                </form>

                {/* First connection / Forgot password section */}
                <div className="mt-6 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface-alt)] p-4 text-center space-y-2">
                  <p className="text-sm font-semibold text-[var(--brand-primary)]">
                    PremiÃ¨re connexion ou mot de passe oubliÃ© ?
                  </p>
                  <p className="text-xs text-[var(--brand-ink)] leading-relaxed">
                    Cliquez sur le bouton ci-dessous pour recevoir un e-mail de rÃ©initialisation de mot de passe, 
                    Ã  condition que votre adresse e-mail ait dÃ©jÃ  Ã©tÃ© enregistrÃ©e dans l&apos;application.
                  </p>
                  <Link href="/auth/forgot-password">
                    <Button variant="outline" className="mt-2 w-full border-[var(--brand-border)] text-[var(--brand-primary)] hover:bg-[var(--brand-surface)] hover:text-[var(--brand-primary)]">
                      <Mail className="mr-2 h-4 w-4" />
                      Recevoir un lien de rÃ©initialisation
                    </Button>
                  </Link>
                </div>
              </>
            ) : (
              /* Role picker step */
              <form onSubmit={handleRoleSelect} className="space-y-6">
                <div className="rounded-lg border bg-muted/30 p-3 mb-2">
                  <p className="text-sm text-muted-foreground">
                    ConnectÃ© en tant que <span className="font-medium text-foreground">{email}</span>
                  </p>
                </div>

                <RadioGroup
                  value={selectedRoleId}
                  onValueChange={setSelectedRoleId}
                  className="space-y-3"
                >
                  {availableRoles.map((role) => (
                    <label
                      key={role.droits_id}
                      htmlFor={`role-${role.droits_id}`}
                      className={`flex items-center gap-3 rounded-lg border p-4 cursor-pointer transition-colors hover:bg-accent ${
                        selectedRoleId === String(role.droits_id) ? "border-primary bg-primary/5 ring-1 ring-primary" : ""
                      }`}
                    >
                      <RadioGroupItem value={String(role.droits_id)} id={`role-${role.droits_id}`} />
                      <div className="flex items-center gap-2 flex-1">
                        <ShieldCheck className="h-5 w-5 text-primary" />
                        <div>
                          <p className="font-medium text-sm">{role.label}</p>
                          <p className="text-xs text-muted-foreground">
                            {role.isPrimary ? "RÃ´le principal" : "Sous-compte"}
                          </p>
                        </div>
                      </div>
                    </label>
                  ))}
                </RadioGroup>

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      setStep("credentials");
                      setError("");
                      setAvailableRoles([]);
                    }}
                    disabled={isLoading}
                  >
                    <ArrowLeft className="h-4 w-4 mr-1" />
                    Retour
                  </Button>
                  <Button 
                    type="submit" 
                    className="flex-1" 
                    disabled={isLoading || !selectedRoleId}
                  >
                    {isLoading ? "Connexion en cours..." : "Continuer"}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
          <CardFooter className="flex flex-col space-y-2 text-center text-sm">
            <p className="text-muted-foreground">{getBrandCopyright()}</p>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}

