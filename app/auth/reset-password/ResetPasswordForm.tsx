"use client"

import type React from "react"

import { useSearchParams, useRouter } from "next/navigation"
import { useState } from "react"
import Link from "next/link"
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { Lock, Eye, EyeOff, ArrowLeft, CheckCircle } from "lucide-react"
import { authApi } from "@/lib/api-utils"
import { BrandLogo } from "@/components/branding/brand-logo"
import { getBrandCopyright } from "@/lib/branding"

export default function ResetPasswordForm() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const token = searchParams.get("token") || ""

  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setMessage(null)
    setIsLoading(true)

    try {
      const data = await authApi.resetPassword(token, password)
      setMessage(data.message)
      toast.success("Mot de passe rÃ©initialisÃ© avec succÃ¨s")
    } catch (error: any) {
      setError(error.data?.error || "Une erreur technique est survenue. Veuillez rÃ©essayer.")
      toast.error("La rÃ©initialisation du mot de passe a Ã©chouÃ©. Le lien est peut-Ãªtre expirÃ©. Demandez un nouveau lien depuis la page de connexion.")
    } finally {
      setIsLoading(false)
    }
  }

  // Si le mot de passe a Ã©tÃ© rÃ©initialisÃ© avec succÃ¨s
  if (message) {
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
              <div className="flex justify-center mb-4">
                <div className="rounded-full bg-green-100 p-3">
                  <CheckCircle className="h-8 w-8 text-green-600" />
                </div>
              </div>
              <CardTitle className="text-2xl font-bold text-primary">Mot de passe rÃ©initialisÃ© !</CardTitle>
              <CardDescription className="text-muted-foreground">{message}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                <p className="text-sm text-green-800">
                  Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.
                </p>
              </div>
            </CardContent>
            <CardFooter className="flex flex-col space-y-4">
              <Button className="w-full" onClick={() => router.push("/login")}>
                Se connecter
              </Button>
              <p className="text-center text-sm text-muted-foreground">{getBrandCopyright()}</p>
            </CardFooter>
          </Card>
        </div>
      </div>
    )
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
            <CardTitle className="text-2xl font-bold text-primary">Nouveau mot de passe</CardTitle>
            <CardDescription className="text-muted-foreground">
              Choisissez un nouveau mot de passe sÃ©curisÃ© pour votre compte
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error && <div className="p-3 mb-4 text-sm text-destructive bg-destructive/10 rounded-md">{error}</div>}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="password">Nouveau mot de passe</Label>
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
                    minLength={6}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-muted-foreground hover:text-foreground transition-colors"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">Le mot de passe doit contenir au moins 6 caractÃ¨res</p>
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "RÃ©initialisation en cours..." : "RÃ©initialiser"}
              </Button>
            </form>
          </CardContent>
          <CardFooter className="flex flex-col space-y-4">
            <Link href="/auth/login" className="flex items-center text-sm text-primary hover:underline">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Retour Ã  la connexion
            </Link>
            <p className="text-center text-sm text-muted-foreground">{getBrandCopyright()}</p>
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}

