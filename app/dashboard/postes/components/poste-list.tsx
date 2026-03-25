"use client";

import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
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
import { Pencil, Trash2, AlertTriangle } from "lucide-react";
import { Poste } from "@/lib/types";
import { useEffect, useState } from "react";
import { postesApi } from "@/lib/api-utils";
import { toast } from "sonner";

interface PosteListProps {
  postes: Poste[];
  onEditPoste: (poste: Poste) => void;
  onDeleteSuccess: () => void;
}

export default function PosteList({ postes, onEditPoste, onDeleteSuccess }: PosteListProps) {
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [blockedDialogOpen, setBlockedDialogOpen] = useState(false);
  const [posteToDelete, setPosteToDelete] = useState<Poste | null>(null);
  const [blockedInfo, setBlockedInfo] = useState<{ activeCount: number; historicalCount: number } | null>(null);
  const [employeeCounts, setEmployeeCounts] = useState<Record<number, number>>({});

  useEffect(() => {
    postesApi.getEmployeeCounts().then(setEmployeeCounts).catch(() => {});
  }, []);

  const handleDeleteClick = (poste: Poste) => {
    setPosteToDelete(poste);
    const count = employeeCounts[poste.id] || 0;
    if (count > 0) {
      setBlockedInfo({ activeCount: count, historicalCount: 0 });
      setBlockedDialogOpen(true);
    } else {
      setDeleteConfirmOpen(true);
    }
  };

  const confirmDelete = async () => {
    if (!posteToDelete) return;
    try {
      await postesApi.delete(posteToDelete.id);
      toast.success("Poste supprimé avec succès");
      setDeleteConfirmOpen(false);
      onDeleteSuccess();
    } catch (error: any) {
      setDeleteConfirmOpen(false);
      if (error.status === 409 && error.data) {
        setBlockedInfo({
          activeCount: error.data.activeCount || 0,
          historicalCount: error.data.historicalCount || 0,
        });
        setBlockedDialogOpen(true);
      } else {
        const msg = error?.data?.error || "Erreur lors de la suppression du poste";
        toast.error(msg);
      }
    }
  };

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nom</TableHead>
              <TableHead>Descriptions</TableHead>
              <TableHead>Effectif</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {postes.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="h-24 text-center">
                  Aucun poste trouvé
                </TableCell>
              </TableRow>
            ) : (
              postes.map((poste) => (
                <TableRow key={poste.id}>
                  <TableCell className="font-medium">{poste.nom}</TableCell>
                  <TableCell>{poste.description || "-"}</TableCell>
                  <TableCell>
                    {employeeCounts[poste.id] || 0}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => onEditPoste(poste)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="destructive"
                        size="icon"
                        onClick={() => handleDeleteClick(poste)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Dialog de confirmation pour les postes sans mobilités */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer le poste</AlertDialogTitle>
            <AlertDialogDescription>
              {posteToDelete && (
                <>
                  Vous êtes sur le point de supprimer le poste <strong>{posteToDelete.nom}</strong>.
                  <br /><br />
                  Les associations avec les formations seront également supprimées.
                  Cette action ne peut pas être annulée.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground">
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog bloquant quand des mobilités existent */}
      <AlertDialog open={blockedDialogOpen} onOpenChange={setBlockedDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Suppression impossible
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 text-sm">
                <p>
                  Le poste <strong>{posteToDelete?.nom}</strong> ne peut pas être supprimé car il est associé à des employés.
                </p>

                {blockedInfo && (
                  <div className="rounded-md border p-3 bg-muted/50 space-y-1">
                    {blockedInfo.activeCount > 0 && (
                      <p><strong>{blockedInfo.activeCount}</strong> employé(s) occupe(nt) actuellement ce poste</p>
                    )}
                    {blockedInfo.historicalCount > 0 && (
                      <p><strong>{blockedInfo.historicalCount}</strong> employé(s) ont occupé ce poste par le passé</p>
                    )}
                  </div>
                )}

                <p className="font-medium">La suppression entraînerait :</p>
                <ul className="list-disc pl-5 space-y-1">
                  {blockedInfo && blockedInfo.activeCount > 0 && (
                    <li>Les employés occupant ce poste se retrouveraient <strong>sans poste assigné</strong></li>
                  )}
                  <li>La <strong>perte de l'historique des postes</strong> dans le parcours professionnel des employés concernés</li>
                  <li>La suppression des <strong>formations assignées</strong> liées à ces mobilités</li>
                  <li>L'impossibilité pour les employés de s'inscrire aux <strong>formations associées</strong> à ce poste</li>
                </ul>

                <p className="text-muted-foreground">
                  Pour supprimer ce poste, vous devez d'abord réassigner tous les employés concernés à un autre poste.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Compris</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
