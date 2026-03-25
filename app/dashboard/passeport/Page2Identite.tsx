import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { User, Calendar, BadgeIcon as IdCard, Briefcase } from "lucide-react"
import type { Utilisateur, Mobilite } from "@/lib/types"
import { branding } from "@/lib/branding"

interface Props {
  utilisateur: Utilisateur
  mobilite?: Mobilite | null
}

export default function Page2Identite({ utilisateur, mobilite }: Props) {
  return (
    <div className="h-full bg-gradient-to-br from-white to-[var(--brand-surface)] p-2">
      <Card className="h-full border-2 border-[var(--brand-primary)] shadow-xl bg-white flex flex-col">
        <CardHeader className="bg-gradient-to-r from-[var(--brand-primary)] to-[var(--brand-primary-dark)] text-white rounded-t-lg py-2 flex-shrink-0">
          <CardTitle className="flex items-center gap-2 text-base">
            <User className="h-4 w-4" />
            IDENTITE DU TITULAIRE
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 flex-1 overflow-hidden">
          <div className="hidden md:flex flex-col md:flex-row gap-3 items-start h-full">
            <div className="flex-shrink-0">
              <div className="relative">
                <div className="w-20 h-24 border-2 border-[var(--brand-primary)] rounded-lg overflow-hidden bg-slate-100 shadow-lg">
                  <Avatar className="w-full h-full rounded-none">
                    <AvatarImage
                      src={utilisateur.photo_url || "/default-user.png"}
                      alt="Photo officielle"
                      className="object-cover"
                    />
                    <AvatarFallback className="rounded-none text-sm bg-slate-200">
                      {utilisateur.prenom?.[0]}
                      {utilisateur.nom?.[0]}
                    </AvatarFallback>
                  </Avatar>
                </div>
                <Badge className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 bg-[var(--brand-secondary)] text-white font-semibold text-xs px-1 py-0">
                  OFFICIELLE
                </Badge>
              </div>
            </div>

            <div className="flex-1 space-y-2 min-h-0">
              <div className="border-b-2 border-[var(--brand-primary)] pb-1">
                <h2 className="text-lg font-bold text-[var(--brand-primary)] uppercase tracking-wide">
                  {utilisateur.prenom} {utilisateur.nom}
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <Card className="border-slate-200">
                  <CardContent className="p-2 space-y-1">
                    <div className="flex items-center gap-1 text-[var(--brand-primary)] font-semibold text-xs">
                      <IdCard className="h-3 w-3" />
                      MATRICULE
                    </div>
                    <div className="font-mono text-xs font-bold bg-slate-100 p-1 rounded">{utilisateur.matricule}</div>
                  </CardContent>
                </Card>

                <Card className="border-slate-200">
                  <CardContent className="p-2 space-y-1">
                    <div className="flex items-center gap-1 text-[var(--brand-primary)] font-semibold text-xs">
                      <IdCard className="h-3 w-3" />
                      E-MAIL
                    </div>
                    <div className="font-mono text-xs font-bold bg-slate-100 p-1 rounded">{utilisateur.email}</div>
                  </CardContent>
                </Card>

                <Card className="border-slate-200">
                  <CardContent className="p-2 space-y-1">
                    <div className="flex items-center gap-1 text-[var(--brand-primary)] font-semibold text-xs">
                      <Calendar className="h-3 w-3" />
                      RECRUTEMENT
                    </div>
                    <div className="font-semibold text-slate-700 text-xs">
                      {new Date(utilisateur.date_recrutement).toLocaleDateString("fr-FR")}
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-slate-200">
                  <CardContent className="p-2 space-y-1">
                    <div className="flex items-center gap-1 text-[var(--brand-primary)] font-semibold text-xs">
                      <Briefcase className="h-3 w-3" />
                      POSTE
                    </div>
                    <div className="font-semibold text-slate-700 text-xs">
                      {mobilite?.poste?.nom || "Non renseigne"}
                    </div>
                    {mobilite?.poste?.description && (
                      <div className="text-xs text-slate-600">{mobilite.poste.description}</div>
                    )}
                  </CardContent>
                </Card>
              </div>

              <div className="flex justify-end">
                <div className="border-2 border-[var(--brand-secondary)] rounded-full p-1 bg-[var(--brand-surface-alt)] transform rotate-12">
                  <div className="text-[var(--brand-secondary)] font-bold text-xs text-center">
                    <div>VALIDE</div>
                    <div>{branding.companyShortName.toUpperCase()}</div>
                    <div className="text-[8px]">{new Date().getFullYear()}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="md:hidden h-full overflow-y-auto space-y-4">
            <div className="text-center space-y-3">
              <div className="flex justify-center">
                <div className="relative">
                  <div className="w-24 h-28 border-2 border-[var(--brand-primary)] rounded-lg overflow-hidden bg-slate-100 shadow-lg">
                    <Avatar className="w-full h-full rounded-none">
                      <AvatarImage
                        src={utilisateur.photo_url || "/default-user.png"}
                        alt="Photo officielle"
                        className="object-cover"
                      />
                      <AvatarFallback className="rounded-none text-lg bg-slate-200">
                        {utilisateur.prenom?.[0]}
                        {utilisateur.nom?.[0]}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                  <Badge className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 bg-[var(--brand-secondary)] text-white font-semibold text-xs px-2 py-1">
                    OFFICIELLE
                  </Badge>
                </div>
              </div>

              <div className="border-b-2 border-[var(--brand-primary)] pb-2">
                <h2 className="text-xl font-bold text-[var(--brand-primary)] uppercase tracking-wide leading-tight">
                  {utilisateur.prenom}
                </h2>
                <h2 className="text-xl font-bold text-[var(--brand-primary)] uppercase tracking-wide">{utilisateur.nom}</h2>
              </div>
            </div>

            <div className="space-y-3">
              <Card className="border-2 border-slate-200 shadow-sm">
                <CardContent className="p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <IdCard className="h-4 w-4 text-[var(--brand-primary)]" />
                    <span className="font-semibold text-[var(--brand-primary)] text-sm">MATRICULE</span>
                  </div>
                  <div className="font-mono text-lg font-bold bg-slate-100 p-2 rounded text-center">
                    {utilisateur.matricule}
                  </div>
                </CardContent>
              </Card>

              <Card className="border-2 border-slate-200 shadow-sm">
                <CardContent className="p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <IdCard className="h-4 w-4 text-[var(--brand-primary)]" />
                    <span className="font-semibold text-[var(--brand-primary)] text-sm">E-MAIL</span>
                  </div>
                  <div className="font-mono text-lg font-bold bg-slate-100 p-2 rounded text-center">
                    {utilisateur.email}
                  </div>
                </CardContent>
              </Card>

              <Card className="border-2 border-slate-200 shadow-sm">
                <CardContent className="p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <Calendar className="h-4 w-4 text-[var(--brand-primary)]" />
                    <span className="font-semibold text-[var(--brand-primary)] text-sm">DATE DE RECRUTEMENT</span>
                  </div>
                  <div className="font-semibold text-slate-700 text-base bg-slate-100 p-2 rounded text-center">
                    {new Date(utilisateur.date_recrutement).toLocaleDateString("fr-FR", {
                      day: "2-digit",
                      month: "long",
                      year: "numeric",
                    })}
                  </div>
                </CardContent>
              </Card>

              <Card className="border-2 border-slate-200 shadow-sm">
                <CardContent className="p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <Briefcase className="h-4 w-4 text-[var(--brand-primary)]" />
                    <span className="font-semibold text-[var(--brand-primary)] text-sm">POSTE ACTUEL</span>
                  </div>
                  <div className="font-semibold text-slate-700 text-base bg-slate-100 p-2 rounded text-center">
                    {mobilite?.poste?.nom || "Non renseigne"}
                  </div>
                  {mobilite?.poste?.description && (
                    <div className="text-sm text-slate-600 mt-2 text-center italic">{mobilite.poste.description}</div>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="flex justify-center pt-2">
              <div className="border-3 border-[var(--brand-secondary)] rounded-full p-3 bg-[var(--brand-surface-alt)] transform rotate-12 shadow-lg">
                <div className="text-[var(--brand-secondary)] font-bold text-center">
                  <div className="text-sm">VALIDE</div>
                  <div className="text-lg">{branding.companyShortName.toUpperCase()}</div>
                  <div className="text-xs">{new Date().getFullYear()}</div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
