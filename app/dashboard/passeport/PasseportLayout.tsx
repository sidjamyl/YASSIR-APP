"use client"
import { useState } from "react"
import { ChevronLeft, ChevronRight, BookOpen, BarChart3 } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import Page1Landing from "./Page1Landing"
import Page2Identite from "./Page2Identite"
import Page3FormationsObligatoires from "./Page3FormationsObligatoires"
import Page4PosteActuel from "./Page4PosteActuel"
import PagePosteSuivant from "./PagePosteSuivant"
import SessionInscriptionDialog from "@/app/passeport/SessionInscriptionDialog"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import EmployeeDashboard from "./EmployeeDashboard"
import type { Utilisateur, Mobilite, FormationAssignee } from "@/lib/types"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ChevronsUpDown, ShieldCheck, Loader2 } from "lucide-react"
import { branding } from "@/lib/branding"

interface PasseportLayoutProps {
  utilisateur: Utilisateur
  mobilites: Mobilite[]
  formationsAssignees: FormationAssignee[]
  isManager?: boolean
}

export default function PasseportLayout({
  utilisateur,
  mobilites,
  formationsAssignees,
  isManager = false,
}: PasseportLayoutProps) {
  const currentMobilite = mobilites.find((m) => m.date_fin === null)
  const previousMobilites = mobilites.filter((m) => m.date_fin !== null)

  const pages = [
    <Page1Landing key="landing" />,
    <Page2Identite key="identite" utilisateur={utilisateur} mobilite={currentMobilite} />,
    <Page3FormationsObligatoires
      key="formations-obligatoires"
      formations={formationsAssignees.filter((f) => f.formation?.obligatoire)}
    />,
    <Page4PosteActuel
      key="poste-actuel"
      mobilite={currentMobilite}
      formations={formationsAssignees.filter((f) => f.mobilite_id === currentMobilite?.id && !f.formation?.obligatoire)}
      isManager={isManager}
    />,
    ...previousMobilites.map((mob, idx) => (
      <PagePosteSuivant
        key={`poste-suivant-${mob.id}`}
        mobilite={mob}
        formations={formationsAssignees.filter((f) => f.mobilite_id === mob.id)}
        isManager={isManager}
        pageNumber={5 + idx}
      />
    )),
  ]

  const [page, setPage] = useState(0)
  const [isFlipping, setIsFlipping] = useState(false)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isDashboardOpen, setIsDashboardOpen] = useState(false)
  const [isSwitching, setIsSwitching] = useState(false)

  const { data: session, update } = useSession()
  const router = useRouter()

  const ROLE_LABELS: Record<number, string> = {
    1: "Administrateur",
    2: "Employe",
    3: "Manager",
  }

  const availableRoles = session?.user?.availableRoles || []
  const activeDroitsId = session?.user?.droits_id
  const hasMultipleRoles = availableRoles.length > 1

  const handleSwitchRole = async (newDroitsId: number) => {
    if (newDroitsId === activeDroitsId || isSwitching) return
    setIsSwitching(true)
    try {
      await update({ activeDroitsId: newDroitsId })
      if (newDroitsId === 1 || newDroitsId === 3) {
        router.push("/dashboard")
      }
      router.refresh()
    } catch {
      console.error("Erreur lors du changement de role")
    } finally {
      setIsSwitching(false)
    }
  }

  const handlePageChange = (newPage: number) => {
    if (newPage === page) return

    setIsFlipping(true)
    setTimeout(() => {
      setPage(newPage)
      setTimeout(() => setIsFlipping(false), 300)
    }, 300)
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-[var(--brand-surface)] to-[var(--brand-surface-alt)] py-4 sm:py-8 md:py-16 px-2 sm:px-4 md:px-8 max-w-screen">
      <div className="w-full max-w-2xl mb-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 sm:h-6 sm:w-6 text-[var(--brand-primary)] flex-shrink-0" />
          <div>
            <h1 className="text-sm sm:text-base md:text-lg font-bold text-[var(--brand-primary)] leading-tight">Passeport de Competences</h1>
            <p className="text-xs text-slate-600 hidden sm:block">{branding.companyName}</p>
          </div>
        </div>
        <div className="flex flex-row sm:flex-row gap-2 w-full sm:w-auto">
          <Button
            variant="outline"
            size="sm"
            className="gap-1 sm:gap-2 text-xs flex-1 sm:flex-none border-[var(--brand-border)] text-[var(--brand-primary)] hover:bg-[var(--brand-surface)]"
            onClick={() => setIsDashboardOpen(true)}
          >
            <BarChart3 className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Voir mon tableau de bord</span>
            <span className="sm:hidden">Tableau de bord</span>
          </Button>
          {hasMultipleRoles && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1 text-xs flex-1 sm:flex-none border-[var(--brand-border)] text-[var(--brand-primary)] hover:bg-[var(--brand-surface)]" disabled={isSwitching}>
                  <ShieldCheck className="h-3 w-3 sm:h-4 sm:w-4" />
                  {isSwitching ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <>
                      <span className="hidden sm:inline">{ROLE_LABELS[activeDroitsId || 0]}</span>
                      <span className="sm:hidden">Role</span>
                    </>
                  )}
                  <ChevronsUpDown className="h-3 w-3 opacity-50" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel className="text-xs">Changer de role</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {availableRoles.map((role: any) => (
                  <DropdownMenuItem
                    key={role.droits_id}
                    onClick={() => handleSwitchRole(role.droits_id)}
                    className={`text-sm ${role.droits_id === activeDroitsId ? "bg-accent font-medium" : ""}`}
                  >
                    <ShieldCheck className="h-3.5 w-3.5 mr-2" />
                    {role.label}
                    {role.droits_id === activeDroitsId && (
                      <Badge variant="secondary" className="ml-auto text-[10px] h-4 px-1">Actif</Badge>
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
        <SessionInscriptionDialog
          utilisateurId={utilisateur.id}
          open={isDialogOpen}
          onOpenChange={setIsDialogOpen}
        />
      </div>

      <Card className="relative w-full max-w-2xl shadow-2xl border-4 border-[var(--brand-primary)] bg-gradient-to-br from-white to-[var(--brand-surface)] overflow-hidden">
        <div className="absolute left-0 top-0 bottom-0 w-6 bg-gradient-to-b from-[var(--brand-primary)] to-[var(--brand-primary-dark)] border-r-2 border-[var(--brand-primary-dark)]">
          <div className="flex flex-col justify-center h-full space-y-3 px-1">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="w-1.5 h-1.5 bg-[var(--brand-secondary)] rounded-full mx-auto" />
            ))}
          </div>
        </div>

        <div className="ml-6 min-h-[400px] flex flex-col">
          <div
            className={`flex-1 p-4 transition-all duration-600 transform-gpu ${
              isFlipping ? "rotateY-90 opacity-0 scale-95" : "rotateY-0 opacity-100 scale-100"
            }`}
            style={{
              transformStyle: "preserve-3d",
              perspective: "1000px",
            }}
          >
            {pages[page]}
          </div>

          <div className="flex justify-between items-center px-4 py-3 bg-gradient-to-r from-white to-[var(--brand-surface)] border-t-2 border-slate-200">
            <Button
              variant="outline"
              size="sm"
              className="flex items-center gap-1 border-[var(--brand-primary)] text-[var(--brand-primary)] hover:bg-[var(--brand-surface)] text-xs px-3 py-1"
              onClick={() => handlePageChange(Math.max(0, page - 1))}
              disabled={page === 0 || isFlipping}
            >
              <ChevronLeft className="h-3 w-3" />
              Precedent
            </Button>

            <div className="flex items-center gap-3">
              <Badge variant="outline" className="font-mono text-xs border-[var(--brand-primary)] text-[var(--brand-primary)] px-2 py-1">
                {page + 1} / {pages.length}
              </Badge>
              <div className="flex gap-1">
                {pages.map((_, i) => (
                  <button
                    key={i}
                    className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                      i === page ? "bg-[var(--brand-primary)] scale-125" : "bg-slate-300 hover:bg-slate-400"
                    }`}
                    onClick={() => handlePageChange(i)}
                    disabled={isFlipping}
                  />
                ))}
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              className="flex items-center gap-1 border-[var(--brand-primary)] text-[var(--brand-primary)] hover:bg-[var(--brand-surface)] text-xs px-3 py-1"
              onClick={() => handlePageChange(Math.min(pages.length - 1, page + 1))}
              disabled={page === pages.length - 1 || isFlipping}
            >
              Suivant
              <ChevronRight className="h-3 w-3" />
            </Button>
          </div>
        </div>

        <div className="absolute inset-0 pointer-events-none opacity-3">
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 -rotate-45">
            <div className="text-4xl font-bold text-[var(--brand-primary)] whitespace-nowrap">{branding.passportWatermark}</div>
          </div>
        </div>
      </Card>

      <Dialog open={isDashboardOpen} onOpenChange={setIsDashboardOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Mon tableau de bord</DialogTitle>
          </DialogHeader>
          <EmployeeDashboard utilisateur={utilisateur} formationsAssignees={formationsAssignees} />
        </DialogContent>
      </Dialog>

      <div className="mt-4 text-center text-xs text-slate-500 max-w-2xl">
        <p className="text-xs">Document officiel emis par {branding.companyName}</p>
        <p className="text-xs">Ce passeport atteste des competences et formations validees</p>
      </div>

      <style jsx>{`
        .rotateY-90 {
          transform: rotateY(90deg);
        }
        .rotateY-0 {
          transform: rotateY(0deg);
        }
      `}</style>
    </div>
  )
}
