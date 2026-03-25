import { useState } from "react";
import { useRouter } from "next/navigation";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { 
  Search,
  BookOpen,
  Calendar,
  Edit,
  Trash2,
  ArrowUpRight,
  Upload
} from "lucide-react";
import { Formation, Poste } from "@/lib/types";
import SessionForm from "../../sessions/components/session-form";

interface FormationListProps {
  formations: Formation[];
  postes: Poste[];
  loading: boolean;
  onAddFormation: () => void;
  onEditFormation: (formation: Formation) => void;
  onDeleteFormation: (formation: Formation) => void;
  onCreateSession: (formation: Formation) => void;
  onImportFormation: () => void;
}

export default function FormationList({
  formations,
  postes,
  loading,
  onAddFormation,
  onEditFormation,
  onDeleteFormation,
  onCreateSession,
  onImportFormation
}: FormationListProps) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [isCreateSessionDialogOpen, setIsCreateSessionDialogOpen] = useState(false);
  const [selectedFormation, setSelectedFormation] = useState<Formation | null>(null);
  const [formationToDelete, setFormationToDelete] = useState<Formation | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const handleDeleteClick = (formation: Formation) => {
    setFormationToDelete(formation);
    setDeleteConfirmOpen(true);
  };

  const confirmDelete = () => {
    if (formationToDelete) {
      onDeleteFormation(formationToDelete);
      setDeleteConfirmOpen(false);
      setFormationToDelete(null);
    }
  };

  const filteredFormations = formations.filter(formation => {
    const searchLower = searchTerm.toLowerCase();
    return (
      formation.nom.toLowerCase().includes(searchLower) ||
      formation.description.toLowerCase().includes(searchLower) ||
      (formation.postes && formation.postes.some(fp =>
        fp.poste?.nom?.toLowerCase().includes(searchLower)
      ))
    );
  });

  // Nouvelle fonction pour ouvrir le SessionForm
  const handleCreateSession = (formation: Formation) => {
    setSelectedFormation(formation);
    setIsCreateSessionDialogOpen(true);
  };

  if (loading) {
    return (
      <CardContent>
        <div className="flex justify-center p-4">Chargement...</div>
      </CardContent>
    );
  }

  return (
    <CardContent>
      <div className="flex flex-col md:flex-row gap-4 justify-between mb-6">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Rechercher une formation..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onImportFormation}>
            <Upload className="mr-2 h-4 w-4" />
            Importer
          </Button>
          <Button onClick={onAddFormation}>
            Ajouter une formation
          </Button>
        </div>
      </div>

      {filteredFormations.length === 0 ? (
        <div className="text-center p-6 border rounded-lg">
          <p className="text-muted-foreground">Aucune formation trouvée</p>
        </div>
      ) : (
        <div className="border rounded-md overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nom</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Obligatoire</TableHead>
                <TableHead>Postes</TableHead>
                <TableHead>Délai validation</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredFormations.map((formation) => (
                <TableRow key={formation.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center">
                      <BookOpen className="h-4 w-4 mr-2 text-muted-foreground" />
                      {formation.nom}
                    </div>
                  </TableCell>
                  <TableCell className="max-w-xs truncate">
                    {formation.description}
                  </TableCell>
                  <TableCell>
                    {formation.type === "interne" ? (
                      <Badge variant="outline">Interne</Badge>
                    ) : (
                      <Badge variant="secondary">Externe</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {formation.obligatoire ? (
                      <Badge variant="default" className="bg-orange-500 text-white">Oui</Badge>
                    ) : (
                      <Badge variant="outline">Non</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {formation.generique ? (
                      <Badge variant="outline">Générique</Badge>
                    ) : formation.postes?.length ? (
                      <div className="flex flex-wrap gap-1">
                        {formation.postes.slice(0, 2).map(fp => (
                          <Badge key={fp.id} variant="secondary">
                            {fp.poste?.nom || `Poste #${fp.poste_id}`}
                          </Badge>
                        ))}
                        {formation.postes.length > 2 && (
                          <Badge variant="outline">+{formation.postes.length - 2}</Badge>
                        )}
                      </div>
                    ) : (
                      <span className="text-muted-foreground">Aucun poste</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {formation.delai_validation ? `${formation.delai_validation} j` : "-"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                     
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onEditFormation(formation)}
                        title="Modifier"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteClick(formation)}
                        title="Supprimer"
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => router.push(`/dashboard/formations/${formation.id}`)}
                        title="Voir les détails"
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
            <AlertDialogDescription>
              {formationToDelete && (
                <>
                  Vous êtes sur le point de supprimer la formation{" "}
                  <strong>&quot;{formationToDelete.nom}&quot;</strong>.
                  <br /><br />
                  Cette action est irréversible. Toutes les sessions et assignations
                  liées à cette formation seront également supprimées.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </CardContent>
  );
}
