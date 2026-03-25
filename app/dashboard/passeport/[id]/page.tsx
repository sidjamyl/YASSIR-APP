"use client"
import PasseportLayout from "../PasseportLayout"
import { useState, useEffect } from "react"
import type { Utilisateur, Mobilite, FormationAssignee } from "@/lib/types"
import { usersApi } from "@/lib/api-utils"
import { useParams, useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Loader2 } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"

export default function PasseportPage() {
  const params = useParams()
  const router = useRouter()
  const [utilisateur, setUtilisateur] = useState<Utilisateur | null>(null)
  const [mobilites, setMobilites] = useState<Mobilite[]>([])
  const [formationsAssignees, setFormationsAssignees] = useState<FormationAssignee[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)

        // Récupération de l'utilisateur
        const userData = await usersApi.getById(params.id as string)
        setUtilisateur(userData)
        setMobilites(userData.mobilites || [])

        // Récupération des formations assignées comme dans assigned-formations-list.tsx
        const formations = await usersApi.getUserFormations(params.id as string)
        setFormationsAssignees(formations)
      } catch (error) {
        console.error("Erreur lors du chargement des données :", error)
        toast.error("Impossible de charger les données du passeport de compétences. Vérifiez votre connexion et actualisez la page.")
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [params.id])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-[var(--brand-surface)] to-[var(--brand-surface-alt)]">
        <Card className="p-8 border-2 border-[var(--brand-primary)]">
          <CardContent className="flex flex-col items-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-[var(--brand-primary)]" />
            <p className="text-[var(--brand-primary)] font-semibold">Chargement du passeport...</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!utilisateur) {
    return (
      <div className="container py-10">
        <Button variant="ghost" onClick={() => router.back()} className="mb-6">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Retour
        </Button>
        <Card className="max-w-md mx-auto border-2 border-red-200">
          <CardContent className="flex flex-col items-center gap-4 p-8">
            <div className="text-red-600 text-6xl">⚠️</div>
            <p className="text-red-600 font-semibold text-center">Utilisateur non trouvé</p>
            <p className="text-slate-600 text-sm text-center">
              Le passeport demandé n'existe pas ou n'est plus accessible.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div>
      <Button
        variant="ghost"
        onClick={() => router.push("/dashboard/employees")}
        className="mb-4"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Retour à la liste des employés
      </Button>
      <PasseportLayout
        utilisateur={utilisateur}
        mobilites={mobilites}
        formationsAssignees={formationsAssignees}
        isManager={utilisateur.droits_id === 1}
      />
    </div>
  )
}
