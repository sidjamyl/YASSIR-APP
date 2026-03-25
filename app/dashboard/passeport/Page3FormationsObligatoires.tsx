import { CheckCircle, XCircle, GraduationCap } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import type { FormationAssignee } from "@/lib/types"
import TrainingDocumentsSections from "@/components/training-documents/training-documents-sections"

interface Props {
  formations: FormationAssignee[]
}

export default function Page3FormationsObligatoires({ formations }: Props) {
  return (
    <div className="h-full bg-gradient-to-br from-white to-[var(--brand-surface)] p-2">
      <Card className="h-full border-2 border-[var(--brand-primary)] shadow-xl flex flex-col">
        <CardHeader className="bg-gradient-to-r from-[var(--brand-secondary)] to-[var(--brand-secondary-dark)] text-white rounded-t-lg py-2 flex-shrink-0">
          <CardTitle className="flex items-center gap-2 text-base">
            <GraduationCap className="h-4 w-4" />
            FORMATIONS OBLIGATOIRES
          </CardTitle>
          <p className="text-white/80 text-xs">Formations requises par la reglementation</p>
        </CardHeader>
        <CardContent className="p-2 flex-1 overflow-hidden">
          <div className="hidden md:block rounded-lg border-2 border-slate-200 overflow-hidden h-full">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-100 hover:bg-slate-100">
                  <TableHead className="text-center font-bold text-slate-700 w-12 text-xs py-1">STATUT</TableHead>
                  <TableHead className="font-bold text-slate-700 text-xs py-1">FORMATION</TableHead>
                  <TableHead className="font-bold text-slate-700 w-16 text-xs py-1">TYPE</TableHead>
                  <TableHead className="font-bold text-slate-700 w-20 text-xs py-1">DATE</TableHead>
                  <TableHead className="text-center font-bold text-slate-700 w-20 text-xs py-1">COMPETENCE</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {formations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-4">
                      <div className="flex flex-col items-center gap-2 text-slate-500">
                        <GraduationCap className="h-6 w-6 opacity-50" />
                        <p className="font-medium text-xs">Aucune formation obligatoire assignee</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  formations.map((f, index) => (
                    <TableRow key={f.id} className={index % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                      <TableCell className="text-center py-1">
                        {f.statut === "completee" ? (
                          <div className="flex flex-col items-center gap-0.5">
                            <CheckCircle className="text-green-600 h-3 w-3" />
                            <Badge variant="secondary" className="bg-green-100 text-green-800 text-[0.6rem] px-1 py-0">
                              OK
                            </Badge>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-0.5">
                            <XCircle className="text-slate-400 h-3 w-3" />
                            <Badge variant="outline" className="text-[0.6rem] px-1 py-0">
                              Attente
                            </Badge>
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="font-medium text-xs py-1">
                        <div>{f.formation?.nom}</div>
                        <TrainingDocumentsSections formationAssignee={f} />
                      </TableCell>
                      <TableCell className="py-1">
                        <Badge variant="outline" className="text-[0.6rem] px-1 py-0">
                          {f.formation?.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-[0.6rem] py-1">
                        {f.date_fin ? new Date(f.date_fin).toLocaleDateString("fr-FR") : "-"}
                      </TableCell>
                      <TableCell className="text-center py-1">
                        {f.competence_acquise === "validee" ? (
                          <Badge className="bg-green-600 hover:bg-green-700 text-[0.6rem] px-1 py-0">Oui</Badge>
                        ) : f.competence_acquise === "rejetee" ? (
                          <Badge className="bg-red-600 hover:bg-red-700 text-[0.6rem] px-1 py-0">Rejetee</Badge>
                        ) : (
                          <Badge variant="secondary" className="bg-slate-200 text-slate-600 text-[0.6rem] px-1 py-0">
                            Non
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="md:hidden h-full overflow-y-auto space-y-3">
            {formations.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-500">
                <GraduationCap className="h-12 w-12 opacity-50 mb-3" />
                <p className="font-medium text-sm text-center">Aucune formation obligatoire assignee</p>
              </div>
            ) : (
              formations.map((f) => (
                <Card key={f.id} className="border-2 border-slate-200 shadow-sm">
                  <CardContent className="p-3">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <h3 className="font-semibold text-sm text-slate-800 leading-tight mb-1">{f.formation?.nom}</h3>
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="outline" className="text-xs px-2 py-0.5">
                            {f.formation?.type}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex flex-col items-center gap-1 ml-2">
                        {f.statut === "completee" ? (
                          <>
                            <CheckCircle className="text-green-600 h-5 w-5" />
                            <Badge variant="secondary" className="bg-green-100 text-green-800 text-xs px-2 py-0.5">
                              OK
                            </Badge>
                          </>
                        ) : (
                          <>
                            <XCircle className="text-slate-400 h-5 w-5" />
                            <Badge variant="outline" className="text-xs px-2 py-0.5">
                              Attente
                            </Badge>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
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
                            <Badge className="bg-green-600 hover:bg-green-700 text-xs px-2 py-0.5">Oui</Badge>
                          ) : f.competence_acquise === "rejetee" ? (
                            <Badge className="bg-red-600 hover:bg-red-700 text-xs px-2 py-0.5">Rejetee</Badge>
                          ) : (
                            <Badge variant="secondary" className="bg-slate-200 text-slate-600 text-xs px-2 py-0.5">
                              Non
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    <TrainingDocumentsSections formationAssignee={f} />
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
