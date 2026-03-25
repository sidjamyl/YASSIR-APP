"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Pencil, BookOpen, CheckCircle, Clock, RotateCw, XCircle, Files } from "lucide-react";
import { FormationAssignee } from "@/lib/types";
import UpdateFormationStatus from "./update-formation-status";
import { usersApi } from "@/lib/api-utils";
import { useSession } from "next-auth/react";
import AttestationManagerDialog from "@/components/training-documents/attestation-manager-dialog";

interface AssignedFormationsListProps {
  employeeId: string;
}

export default function AssignedFormationsList({ employeeId }: AssignedFormationsListProps) {
  const { data: authSession } = useSession();
  const isManager = authSession?.user?.droits_id === 3;
  const [formations, setFormations] = useState<FormationAssignee[]>([]);
  const [filteredFormations, setFilteredFormations] = useState<FormationAssignee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showUpdateDialog, setShowUpdateDialog] = useState(false);
  const [selectedFormation, setSelectedFormation] = useState<FormationAssignee | null>(null);
  const [documentsDialogOpen, setDocumentsDialogOpen] = useState(false);
  const [selectedFormationForDocuments, setSelectedFormationForDocuments] = useState<FormationAssignee | null>(null);
  
  const fetchFormations = async () => {
    try {
      setLoading(true);
      // Utiliser l'API pour récupérer les formations assignées
      const data = await usersApi.getUserFormations(employeeId);
      setFormations(data);
      setFilteredFormations(data);
    } catch (error) {
      console.error("Error fetching formations:", error);
      toast.error("Impossible de charger les formations assignées à cet employé. Veuillez actualiser la page.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFormations();
  }, [employeeId]);

  // Filter formations when search term changes
  useEffect(() => {
    if (!formations) return;
    
    const term = searchTerm.toLowerCase().trim();
    
    if (!term) {
      setFilteredFormations(formations);
      return;
    }
    
    const filtered = formations.filter(formation => {
      const formationName = formation.formation?.nom?.toLowerCase() || "";
      const formationDesc = formation.formation?.description?.toLowerCase() || "";
      
      return (
        formationName.includes(term) || 
        formationDesc.includes(term)
      );
    });
    
    setFilteredFormations(filtered);
  }, [searchTerm, formations]);

  const handleUpdateStatus = (formation: FormationAssignee) => {
    setSelectedFormation(formation);
    setShowUpdateDialog(true);
  };

  const handleManageDocuments = (formation: FormationAssignee) => {
    setSelectedFormationForDocuments(formation);
    setDocumentsDialogOpen(true);
  };

  const handleDocumentsChange = (updatedDocuments: FormationAssignee["attestation_documents"]) => {
    if (!selectedFormationForDocuments) {
      return;
    }

    const updateFormationDocuments = (items: FormationAssignee[]) =>
      items.map((item) =>
        item.id === selectedFormationForDocuments.id
          ? { ...item, attestation_documents: updatedDocuments || [] }
          : item
      );

    setFormations((currentItems) => updateFormationDocuments(currentItems));
    setFilteredFormations((currentItems) => updateFormationDocuments(currentItems));
    setSelectedFormationForDocuments((currentFormation) =>
      currentFormation ? { ...currentFormation, attestation_documents: updatedDocuments || [] } : currentFormation
    );
  };

  const getStatusBadge = (status: string) => {
    switch(status) {
      case "non_faite":
        return <Badge variant="outline"><Clock className="mr-1 h-3 w-3" />Non commencée</Badge>;
      case "en_cours":
        return <Badge variant="secondary"><RotateCw className="mr-1 h-3 w-3" />En cours</Badge>;
      case "completee":
        return <Badge variant="default"><CheckCircle className="mr-1 h-3 w-3" />Complétée</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // Vérifier s'il existe au moins une formation non complétée
  const hasNonCompletedFormations = filteredFormations.some(
    (formation) => formation.statut !== "completee"
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        <p className="ml-2">Chargement des formations...</p>
      </div>
    );
  }

  if (formations.length === 0) {
    return (
      <div className="border rounded-md p-8 bg-background text-center">
        <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium mb-2">Aucune formation assignée</h3>
        <p className="text-muted-foreground mb-6">
          Cet employé n'a pas encore de formations assignées.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <Search className="h-4 w-4 mr-2 text-muted-foreground" />
          <Input
            placeholder="Rechercher une formation..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-[300px]"
          />
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="text-sm text-muted-foreground">
            {filteredFormations.length} formation(s) assignée(s)
          </span>
        </div>
      </div>

      <div className="border rounded-md">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Formation</TableHead>
              <TableHead>Date assignation</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead>Période</TableHead>
              <TableHead>Validée</TableHead>
              {!isManager && <TableHead>Attestations</TableHead>}
              {/* Vérifier s'il y a au moins une formation non complétée */}
              {hasNonCompletedFormations && (
                <TableHead className="text-right">Actions</TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredFormations.length === 0 ? (
              <TableRow>
                <TableCell 
                  colSpan={5 + (!isManager ? 1 : 0) + (hasNonCompletedFormations ? 1 : 0)}
                  className="text-center py-10 text-muted-foreground"
                >
                  {searchTerm ? "Aucun résultat ne correspond à votre recherche" : "Aucune formation assignée"}
                </TableCell>
              </TableRow>
            ) : (
              filteredFormations.map((formation) => (
                <TableRow key={formation.id}>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium">{formation.formation?.nom}</span>
                      {formation.session && (
                        <span className="text-xs text-muted-foreground">
                          Session: {formation.session.nom}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {formation.date_assignation ? 
                      new Date(formation.date_assignation).toLocaleDateString("fr-FR") : 
                      "-"
                    }
                  </TableCell>
                  <TableCell>{getStatusBadge(formation.statut)}</TableCell>
                  <TableCell>
                    {formation.date_debut ? (
                      <span className="whitespace-nowrap">
                        {new Date(formation.date_debut).toLocaleDateString("fr-FR")}
                        {formation.date_fin && (
                          <span>
                            {" → "}
                            {new Date(formation.date_fin).toLocaleDateString("fr-FR")}
                          </span>
                        )}
                      </span>
                    ) : (
                      "-"
                    )}
                  </TableCell>
                  <TableCell>
                    {formation.competence_acquise === "validee" ? (
                      <Badge variant="default" className="bg-green-100 text-green-800">
                        <CheckCircle className="h-3 w-3 mr-1" /> Acquise
                      </Badge>
                    ) : formation.competence_acquise === "rejetee" ? (
                      <Badge variant="destructive" className="bg-red-100 text-red-800">
                        <XCircle className="h-3 w-3 mr-1" /> Rejetée
                      </Badge>
                    ) : formation.statut === "completee" ? (
                      <Badge variant="outline" className="bg-yellow-100 text-yellow-800">
                        <Clock className="h-3 w-3 mr-1" /> En attente
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-gray-100">
                        <XCircle className="h-3 w-3 mr-1" /> Non applicable
                      </Badge>
                    )}
                  </TableCell>
                  {!isManager && (
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">
                          {formation.attestation_documents?.length || 0}
                        </Badge>
                        <Button variant="outline" size="sm" onClick={() => handleManageDocuments(formation)}>
                          <Files className="mr-1 h-3.5 w-3.5" />
                          Gérer
                        </Button>
                      </div>
                    </TableCell>
                  )}
                  {/* Afficher le bouton seulement pour les formations non complétées */}
                  {hasNonCompletedFormations && (
                    <TableCell className="text-right">
                      {formation.statut !== "completee" && !isManager ? (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => handleUpdateStatus(formation)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      ) : null}
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {selectedFormation && (
        <UpdateFormationStatus
          open={showUpdateDialog}
          onOpenChange={setShowUpdateDialog}
          formation={selectedFormation}
          onSuccess={fetchFormations}
        />
      )}

      <AttestationManagerDialog
        open={documentsDialogOpen}
        onOpenChange={(open) => {
          setDocumentsDialogOpen(open);
          if (!open) {
            setSelectedFormationForDocuments(null);
          }
        }}
        formationAssigneeId={selectedFormationForDocuments?.id ?? null}
        formationLabel={selectedFormationForDocuments?.formation?.nom || "cette formation"}
        employeeLabel={selectedFormationForDocuments?.utilisateur
          ? `${selectedFormationForDocuments.utilisateur.prenom} ${selectedFormationForDocuments.utilisateur.nom}`
          : undefined}
        onDocumentsChange={handleDocumentsChange}
      />
    </div>
  );
}
