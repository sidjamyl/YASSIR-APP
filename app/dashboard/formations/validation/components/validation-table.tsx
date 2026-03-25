import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { CardContent } from "@/components/ui/card";
import { CheckCircle, Clock, RotateCw, UserCheck } from "lucide-react";
import { FormationAssignee } from "@/lib/types";
import { formationsAssigneesApi } from "@/lib/api-utils";
import { toast } from "sonner";
import { differenceInDays, parseISO } from "date-fns";
import { useSession } from "next-auth/react";

interface ValidationTableProps {
  formationsToValidate: FormationAssignee[];
  onValidate: (id: number, joursRestants: number, etat: "validee" | "rejetee") => void;
  loading: boolean;
}

export default function ValidationTable({
  formationsToValidate,
  onValidate,
  loading
}: ValidationTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pendingValidation, setPendingValidation] = useState<{id: number, joursRestants: number, etat: "validee" | "rejetee"} | null>(null);
  const { data: authSession } = useSession();
  const managerId = authSession?.user?.id;
  const isManager = authSession?.user?.droits_id === 3;
  

  const filteredFormations = formationsToValidate.filter((fa) => {
    if (isManager && managerId) {
      const isMyEmployee = fa.utilisateur?.manager_id === parseInt(managerId as string);
      if (!isMyEmployee) {
        return false;
      }
    }

    const searchLower = searchTerm.toLowerCase();
    return (
      (fa.formation?.nom && fa.formation.nom.toLowerCase().includes(searchLower)) ||
      (fa.utilisateur?.nom && fa.utilisateur.nom.toLowerCase().includes(searchLower)) ||
      (fa.utilisateur?.prenom && fa.utilisateur.prenom.toLowerCase().includes(searchLower)) ||
      (fa.utilisateur?.matricule && fa.utilisateur.matricule.toLowerCase().includes(searchLower))
    );
  });

  const getStatusBadge = (status: string) => {
    switch(status) {
      case "non_faite":
        return <Badge variant="outline" className="bg-gray-100"><Clock className="mr-1 h-3 w-3" />Non commencée</Badge>;
      case "en_cours":
        return <Badge variant="default" className="bg-blue-500"><RotateCw className="mr-1 h-3 w-3" />En cours</Badge>;
      case "completee":
        return <Badge variant="default" className="bg-green-500"><CheckCircle className="mr-1 h-3 w-3" />Complétée</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const handleValidateFormation = async (id: number, joursRestants: number, etat: "validee" | "rejetee") => {
    try {
      await formationsAssigneesApi.valider(id, { competence_acquise: etat });
      onValidate(id, joursRestants, etat);
    } catch (error: any) {
      const msg = error?.data?.error || ("Erreur lors de la " + (etat === "validee" ? "validation" : "rejection") + " de la formation");
      toast.error(msg);
    }
  };

  const handleValidateClick = (id: number, joursRestants: number, etat: "validee" | "rejetee") => {
    if (joursRestants > 0) {
      setPendingValidation({ id, joursRestants, etat });
      setDialogOpen(true);
    } else {
      handleValidateFormation(id, joursRestants, etat); // Correction ici
    }
  };

  // Fonction utilitaire pour afficher le temps restant
  const renderDelaiValidation = (fa: FormationAssignee) => {
    // Récupérer le délai de validation de la session ou de la formation
    const delaiSession = fa.session?.delai_validation;
    const delaiFormation = fa.formation?.delai_validation;
    const delai = delaiSession ?? delaiFormation ?? 0;

    // Utiliser la date de complétion réelle de l'employé
    const dateReference =  fa.date_fin 
    if (!dateReference || !delai) return <span className="text-muted-foreground">-</span>;

    // Calcul du temps restant
    const dateRefObj = typeof dateReference === "string" ? parseISO(dateReference) : new Date(dateReference);
    const joursDepuisFin = differenceInDays(new Date(), dateRefObj);
    const joursRestants = delai - joursDepuisFin;

    const color = joursRestants > 0 ? "text-red-600 font-semibold" : "text-green-600 font-semibold";
    const label = joursRestants > 0
      ? `${joursRestants} jour(s) restants`
      : "Délai dépassé";

    return (
      <span className={color}>{label}</span>
    );
  };

  if (loading) {
    return (
      <CardContent>
        <div className="flex justify-center p-4">Chargement...</div>
      </CardContent>
    );
  }

  if (formationsToValidate.length === 0) {
    return (
      <CardContent>
        <div className="text-center p-8 border rounded-md bg-muted/20">
          <p>Aucune formation en attente de validation</p>
        </div>
      </CardContent>
    );
  }

  return (
    <CardContent>
      <div className="p-4 flex items-center justify-between border-b">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher une formation à valider..."
            className="pl-8 w-[300px]"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div>
          <span className="text-sm text-muted-foreground">
            {filteredFormations.length} formation(s) à valider
          </span>
        </div>
      </div>
      
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Employé</TableHead>
            <TableHead>Formation</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead>Date de fin</TableHead>
            <TableHead>Présences</TableHead>
            <TableHead>Délai validation</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredFormations.map((fa) => {
            // Calcul du délai pour le bouton de validation
            const delaiSession = fa.session?.delai_validation;
            const delaiFormation = fa.formation?.delai_validation;
            const delai = delaiSession ?? delaiFormation ?? 0;
            const dateFin = fa.date_fin;
            let joursRestants = 0;

            if (dateFin && delai) {
              const dateFinObj = typeof dateFin === "string" ? parseISO(dateFin) : new Date(dateFin);
              const joursDepuisFin = differenceInDays(new Date(), dateFinObj);
              joursRestants = delai - joursDepuisFin;
            }

            return (
              <TableRow key={fa.id}>
                <TableCell>
                  <div className="flex flex-col">
                    <span className="font-medium">
                      {fa.utilisateur?.prenom} {fa.utilisateur?.nom}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {fa.utilisateur?.matricule}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <div>
                    <p className="font-medium">{fa.formation?.nom}</p>
                    <p className="text-sm text-muted-foreground truncate max-w-xs">
                      {fa.formation?.description}
                    </p>
                  </div>
                </TableCell>
                <TableCell>
                  {getStatusBadge(fa.statut)}
                </TableCell>
                <TableCell>
                  {fa.date_fin ? (
                    new Date(fa.date_fin).toLocaleDateString()
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </TableCell>
                <TableCell>
                  {(() => {
                    const faAny = fa as any;
                    const presencesList = faAny._presences || [];
                    const totalSeances = faAny._totalSeances || 0;
                    if (totalSeances === 0) return <span className="text-muted-foreground text-xs">—</span>;
                    const presentCount = presencesList.filter((p: any) => p.present).length;
                    const absentCount = presencesList.length - presentCount;
                    const allAbsent = presencesList.length > 0 && presentCount === 0;
                    return (
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs">{presentCount}/{totalSeances} présent(s)</span>
                        {allAbsent && (
                          <Badge variant="destructive" className="text-xs">Absent total</Badge>
                        )}
                        {absentCount > 0 && !allAbsent && (
                          <span className="text-xs text-orange-600">{absentCount} absence(s)</span>
                        )}
                      </div>
                    );
                  })()}
                </TableCell>
                <TableCell>
                  {renderDelaiValidation(fa)}
                </TableCell>
                <TableCell className="text-right align-middle">
                  <div className="flex flex-row gap-2 items-center justify-end">
                    <Button 
                      onClick={() => handleValidateClick(fa.id, joursRestants, "validee")}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <UserCheck className="mr-2 h-4 w-4" />
                      Valider
                    </Button>
                    <Button 
                      onClick={() => handleValidateClick(fa.id, joursRestants, "rejetee")}
                      className="bg-red-600 hover:bg-red-700"
                    >
                      Rejeter
                    </Button>
                  </div>
                  {/* Dialog warning si besoin */}
                  <Dialog open={dialogOpen && pendingValidation?.id === fa.id} onOpenChange={setDialogOpen}>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Attention</DialogTitle>
                      </DialogHeader>
                      <div className="text-orange-600 font-semibold mb-2">
                        Le délai de validation n'est pas dépassé ({joursRestants} jour(s) restants).
                      </div>
                      <div>
                        Voulez-vous quand même {pendingValidation?.etat === "validee" ? "valider" : "rejeter"} cette formation&nbsp;?
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setDialogOpen(false)}>
                          Annuler
                        </Button>
                        <Button
                          className={pendingValidation?.etat === "validee" ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"}
                          onClick={async () => {
                            if (pendingValidation) {
                              await handleValidateFormation(pendingValidation.id, pendingValidation.joursRestants, pendingValidation.etat); // Correction ici
                              setDialogOpen(false);
                              setPendingValidation(null);
                            }
                          }}
                        >
                          {pendingValidation?.etat === "validee" ? "Valider quand même" : "Rejeter quand même"}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <div className="mt-8 p-4 bg-muted/20 rounded-lg border">
        <h3 className="text-lg font-medium mb-2">Validation des compétences</h3>
        <p className="text-sm text-muted-foreground">
          La validation d'une formation confirme que l'employé a acquis les compétences 
          nécessaires. Une fois validée, la formation sera marquée comme "compétence acquise"
          dans le passeport de l'employé.
        </p>
      </div>
    </CardContent>
  );
}
