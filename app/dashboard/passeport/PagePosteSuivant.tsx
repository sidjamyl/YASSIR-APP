import { CheckCircle, XCircle, Stamp, History } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import type { Mobilite, FormationAssignee } from "@/lib/types"
import TrainingDocumentsSections from "@/components/training-documents/training-documents-sections"

interface Props {
  mobilite: Mobilite
  formations: FormationAssignee[]
  isManager?: boolean
  pageNumber?: number
}

export default function PagePosteSuivant({ mobilite, formations, isManager, pageNumber }: Props) {
  return (
    <div className="h-full bg-gradient-to-br from-white to-[var(--brand-surface)] p-2">
      <Card className="h-full border-2 border-[var(--brand-primary)] shadow-xl">
        <CardHeader className="bg-gradient-to-r from-[var(--brand-primary)] to-[var(--brand-secondary)] text-white rounded-t-lg p-2">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-1 text-lg">
              <History className="h-5 w-5" />
              <span className="hidden sm:inline">POSTE PRECEDENT: {mobilite.poste?.nom || "Inconnu"}</span>
              <span className="sm:hidden">POSTE: {mobilite.poste?.nom || "Inconnu"}</span>
              {pageNumber && (
                <Badge variant="secondary" className="ml-1 bg-white/20 text-white text-xs">
                  Page {pageNumber}
                </Badge>
              )}
            </CardTitle>
            {mobilite.cachet_id && (
              <div className="flex items-center gap-1 bg-white/20 rounded-full px-2 py-0.5">
                <Stamp className="h-4 w-4" />
                <span className="text-xs font-semibold">Certifie</span>
              </div>
            )}
          </div>
          <div className="text-white/80 text-xs font-mono">
            {mobilite.date_debut && (
              <>
                Du{" "}
                {new Date(mobilite.date_debut).toLocaleDateString("fr-FR", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
                {" au "}
                {mobilite.date_fin
                  ? new Date(mobilite.date_fin).toLocaleDateString("fr-FR", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })
                  : "Present"}
              </>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-2">
          <div className="hidden md:block rounded-lg border-2 border-slate-200 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-100 hover:bg-slate-100">
                  <TableHead className="text-center font-bold text-slate-700 w-12 text-sm">STATUT</TableHead>
                  <TableHead className="font-bold text-slate-700 text-sm">FORMATION</TableHead>
                  <TableHead className="font-bold text-slate-700 w-20 text-sm">TYPE</TableHead>
                  <TableHead className="font-bold text-slate-700 w-24 text-sm">DATE</TableHead>
                  <TableHead className="text-center font-bold text-slate-700 w-24 text-sm">COMPETENCE</TableHead>
                  {isManager && (
                    <TableHead className="text-center font-bold text-slate-700 w-24 text-sm">VALIDATION</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {formations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={isManager ? 6 : 5} className="text-center py-4">
                      <div className="flex flex-col items-center gap-1 text-slate-500">
                        <History className="h-8 w-8 opacity-50" />
                        <p className="font-medium text-sm">Aucune formation suivie durant cette mobilite</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  formations.map((f, index) => (
                    <TableRow key={f.id} className={index % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                      <TableCell className="text-center p-1">
                        {f.statut === "completee" ? (
                          <div className="flex flex-col items-center gap-0.5">
                            <CheckCircle className="text-green-600 h-4 w-4" />
                            <Badge variant="secondary" className="bg-green-100 text-green-800 text-[0.6rem]">
                              Valide
                            </Badge>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-0.5">
                            <XCircle className="text-slate-400 h-4 w-4" />
                            <Badge variant="outline" className="text-[0.6rem]">
                              Incomplet
                            </Badge>
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="font-medium text-sm p-1">
                        <div>{f.formation?.nom}</div>
                        <TrainingDocumentsSections formationAssignee={f} />
                      </TableCell>
                      <TableCell className="p-1">
                        <Badge variant="outline" className="text-xs">{f.formation?.type}</Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs p-1">
                        {f.date_fin ? new Date(f.date_fin).toLocaleDateString("fr-FR") : "-"}
                      </TableCell>
                      <TableCell className="text-center p-1">
                        {f.competence_acquise === "validee" ? (
                          <Badge className="bg-green-600 hover:bg-green-700 text-xs">Acquise</Badge>
                        ) : f.competence_acquise === "rejetee" ? (
                          <Badge className="bg-red-600 hover:bg-red-700 text-xs">Rejetee</Badge>
                        ) : (
                          <Badge variant="secondary" className="bg-slate-200 text-slate-600 text-xs">Non acquise</Badge>
                        )}
                      </TableCell>
                      {isManager && (
                        <TableCell className="text-center p-1">
                          {f.valide_par_manager ? (
                            <Badge className="bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-dark)] text-xs">Validee</Badge>
                          ) : (
                            <Badge variant="secondary" className="bg-[var(--brand-surface-alt)] text-[var(--brand-primary)] text-xs">Non validee</Badge>
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="md:hidden h-full overflow-y-auto space-y-3">
            {formations.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-500">
                <History className="h-12 w-12 opacity-50 mb-3" />
                <p className="font-medium text-sm text-center">Aucune formation suivie durant cette mobilite</p>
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
                            <Badge variant="outline" className="text-xs px-2 py-0.5">Incomplet</Badge>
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
                            <Badge variant="secondary" className="bg-[var(--brand-surface-alt)] text-[var(--brand-primary)] text-xs px-2 py-0.5">Non validee</Badge>
                          )}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
