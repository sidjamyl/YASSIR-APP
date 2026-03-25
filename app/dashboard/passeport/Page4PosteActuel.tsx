"use client"

import { CheckCircle, XCircle, Stamp, Briefcase } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { Mobilite, FormationAssignee } from "@/lib/types"
import TrainingDocumentsSections from "@/components/training-documents/training-documents-sections"
import { branding } from "@/lib/branding"

interface Props {
  mobilite?: Mobilite | null
  formations: FormationAssignee[]
  isManager?: boolean
}

export default function Page4PosteActuel({ mobilite, formations, isManager }: Props) {
  return (
    <div className="h-full w-full bg-gradient-to-br from-white to-[var(--brand-surface)] p-2 sm:p-4">
      <Card className="h-full border-2 border-[var(--brand-primary)] shadow-xl flex flex-col">
        <CardHeader className="bg-gradient-to-r from-[var(--brand-primary)] to-[var(--brand-primary-dark)] text-white rounded-t-lg py-3 sm:py-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg lg:text-xl">
              <Briefcase className="h-4 w-4 sm:h-5 sm:w-5" />
              <span className="hidden sm:inline">FORMATIONS DU POSTE ACTUEL</span>
              <span className="sm:hidden">POSTE ACTUEL</span>
            </CardTitle>
            {mobilite?.cachet_id && (
              <div className="flex items-center gap-2 bg-white/20 rounded-full px-3 py-1">
                <Stamp className="h-4 w-4" />
                <span className="text-sm font-semibold hidden sm:inline">Certifie {branding.companyShortName}</span>
                <span className="text-xs font-semibold sm:hidden">Certifie</span>
              </div>
            )}
          </div>
          <p className="text-white/80 text-xs sm:text-sm">Formations specifiques au poste occupe actuellement</p>
        </CardHeader>
        <CardContent className="p-3 sm:p-4 flex-1 overflow-hidden flex flex-col">
          <div className="hidden md:block rounded-lg border-2 border-slate-200 overflow-hidden flex-1">
            <div className="overflow-auto h-full">
              <Table>
                <TableHeader className="sticky top-0 bg-slate-100">
                  <TableRow className="hover:bg-slate-100">
                    <TableHead className="text-center font-bold text-slate-700 w-16 sm:w-20 text-xs sm:text-sm py-2">STATUT</TableHead>
                    <TableHead className="font-bold text-slate-700 text-xs sm:text-sm py-2">FORMATION</TableHead>
                    <TableHead className="font-bold text-slate-700 w-20 sm:w-24 text-xs sm:text-sm py-2">TYPE</TableHead>
                    <TableHead className="font-bold text-slate-700 w-24 sm:w-28 text-xs sm:text-sm py-2">DATE</TableHead>
                    <TableHead className="text-center font-bold text-slate-700 w-24 sm:w-28 text-xs sm:text-sm py-2">COMPETENCE</TableHead>
                    {isManager && (
                      <TableHead className="text-center font-bold text-slate-700 w-24 sm:w-28 text-xs sm:text-sm py-2">VALIDATION</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {formations.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={isManager ? 6 : 5} className="text-center py-8 sm:py-12">
                        <div className="flex flex-col items-center gap-3 text-slate-500">
                          <Briefcase className="h-8 w-8 sm:h-12 sm:w-12 opacity-50" />
                          <p className="font-medium text-sm sm:text-base">Aucune formation assignee pour ce poste</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    formations.map((f, index) => (
                      <TableRow key={f.id} className={index % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                        <TableCell className="text-center py-2 sm:py-3">
                          {f.statut === "completee" ? (
                            <div className="flex flex-col items-center gap-1">
                              <CheckCircle className="text-green-600 h-4 w-4 sm:h-5 sm:w-5" />
                              <Badge variant="secondary" className="bg-green-100 text-green-800 text-xs">Valide</Badge>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-1">
                              <XCircle className="text-slate-400 h-4 w-4 sm:h-5 sm:w-5" />
                              <Badge variant="outline" className="text-xs">En cours</Badge>
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="font-medium text-xs sm:text-sm py-2 sm:py-3">
                          <div>{f.formation?.nom}</div>
                          <TrainingDocumentsSections formationAssignee={f} />
                        </TableCell>
                        <TableCell className="py-2 sm:py-3">
                          <Badge variant="outline" className="text-xs px-2 py-1">{f.formation?.type}</Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs sm:text-sm py-2 sm:py-3">
                          {f.date_fin ? new Date(f.date_fin).toLocaleDateString("fr-FR") : "-"}
                        </TableCell>
                        <TableCell className="text-center py-2 sm:py-3">
                          {f.competence_acquise === "validee" ? (
                            <Badge className="bg-green-600 hover:bg-green-700 text-xs px-2 py-1">Acquise</Badge>
                          ) : f.competence_acquise === "rejetee" ? (
                            <Badge className="bg-red-600 hover:bg-red-700 text-xs px-2 py-1">Rejetee</Badge>
                          ) : (
                            <Badge variant="secondary" className="bg-slate-200 text-slate-600 text-xs px-2 py-1">Non acquise</Badge>
                          )}
                        </TableCell>
                        {isManager && (
                          <TableCell className="text-center py-2 sm:py-3">
                            {f.valide_par_manager ? (
                              <Badge className="bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-dark)] text-xs px-2 py-1">Validee</Badge>
                            ) : (
                              <Badge variant="secondary" className="bg-[var(--brand-surface-alt)] text-[var(--brand-primary)] text-xs px-2 py-1">En attente</Badge>
                            )}
                          </TableCell>
                        )}
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          <div className="md:hidden flex-1 overflow-y-auto space-y-3">
            {formations.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-500">
                <Briefcase className="h-12 w-12 opacity-50 mb-3" />
                <p className="font-medium text-sm text-center">Aucune formation assignee pour ce poste</p>
              </div>
            ) : (
              formations.map((f) => (
                <Card key={f.id} className="border-2 border-slate-200 shadow-sm">
                  <CardContent className="p-3">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <h3 className="font-semibold text-sm text-slate-800 leading-tight mb-1">{f.formation?.nom}</h3>
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="outline" className="text-xs px-2 py-0.5">{f.formation?.type}</Badge>
                        </div>
                      </div>
                      <div className="flex flex-col items-center gap-1 ml-2">
                        {f.statut === "completee" ? (
                          <>
                            <CheckCircle className="text-green-600 h-5 w-5" />
                            <Badge variant="secondary" className="bg-green-100 text-green-800 text-xs px-2 py-0.5">Valide</Badge>
                          </>
                        ) : (
                          <>
                            <XCircle className="text-slate-400 h-5 w-5" />
                            <Badge variant="outline" className="text-xs px-2 py-0.5">En cours</Badge>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs mb-2">
                      <div>
                        <span className="font-medium text-slate-600">Date :</span>
                        <div className="font-mono text-slate-800 mt-0.5">
                          {f.date_fin ? new Date(f.date_fin).toLocaleDateString("fr-FR") : "-"}
                        </div>
                      </div>
                      <div>
                        <span className="font-medium text-slate-600">Competence :</span>
                        <div className="mt-0.5">
                          {f.competence_acquise === "validee" ? (
                            <Badge className="bg-green-600 hover:bg-green-700 text-xs px-2 py-0.5">Acquise</Badge>
                          ) : f.competence_acquise === "rejetee" ? (
                            <Badge className="bg-red-600 hover:bg-red-700 text-xs px-2 py-0.5">Rejetee</Badge>
                          ) : (
                            <Badge variant="secondary" className="bg-slate-200 text-slate-600 text-xs px-2 py-0.5">Non acquise</Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    <TrainingDocumentsSections formationAssignee={f} />

                    {isManager && (
                      <div className="pt-2 border-t border-slate-200">
                        <span className="font-medium text-slate-600 text-xs">Validation manager :</span>
                        <div className="mt-1">
                          {f.valide_par_manager ? (
                            <Badge className="bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-dark)] text-xs px-2 py-0.5">Validee</Badge>
                          ) : (
                            <Badge variant="secondary" className="bg-[var(--brand-surface-alt)] text-[var(--brand-primary)] text-xs px-2 py-0.5">En attente</Badge>
                          )}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>

          {isManager && mobilite && !mobilite.cachet_id && (
            <div className="mt-3 sm:mt-4 flex justify-end flex-shrink-0">
              <Button
                size="sm"
                className="bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-dark)] text-white font-semibold px-4 py-2 shadow-lg text-xs sm:text-sm"
                onClick={() => alert("Valider la mobilite (a implementer)")}
              >
                <Stamp className="mr-2 h-3 w-3 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">Apposer le cachet officiel</span>
                <span className="sm:hidden">Valider</span>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
