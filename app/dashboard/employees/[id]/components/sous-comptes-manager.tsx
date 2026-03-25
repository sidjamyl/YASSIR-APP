"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useSession } from "next-auth/react";
import { usersApi } from "@/lib/api-utils";
import { SousCompte } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ShieldPlus, Trash2, UserCog, Loader2 } from "lucide-react";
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

const ROLE_LABELS: Record<number, string> = {
  1: "Administrateur",
  2: "Employé",
  3: "Manager",
};

const ROLE_COLORS: Record<number, string> = {
  1: "bg-blue-100 text-blue-800 border-blue-200",
  2: "bg-green-100 text-green-800 border-green-200",
  3: "bg-purple-100 text-purple-800 border-purple-200",
};

interface SousComptesManagerProps {
  employeeId: number;
  primaryDroitsId: number | null;
}

export default function SousComptesManager({ employeeId, primaryDroitsId }: SousComptesManagerProps) {
  const { data: session, update: updateSession } = useSession();
  const [sousComptes, setSousComptes] = useState<SousCompte[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [selectedRole, setSelectedRole] = useState<string>("");
  const [deleteTarget, setDeleteTarget] = useState<SousCompte | null>(null);

  // Vérifier si l'admin édite son propre compte
  const isEditingSelf = session?.user?.id !== undefined && Number(session.user.id) === employeeId;

  // Rafraîchir la session si on édite son propre compte
  const refreshSessionIfSelf = async () => {
    if (isEditingSelf) {
      await updateSession({ refreshRoles: true });
    }
  };

  const fetchSousComptes = async () => {
    try {
      setLoading(true);
      const data = await usersApi.getSousComptes(employeeId);
      setSousComptes(data);
    } catch {
      toast.error("Impossible de charger les sous-comptes de cet employé.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSousComptes();
  }, [employeeId]);

  // Rôles encore disponibles (ni principal, ni déjà sous-compte)
  const usedRoleIds = new Set([primaryDroitsId, ...sousComptes.map((sc) => sc.droits_id)]);
  const availableRoles = [1, 2, 3].filter((id) => !usedRoleIds.has(id));

  const handleAdd = async () => {
    if (!selectedRole) return;
    try {
      setAdding(true);
      const newSc = await usersApi.addSousCompte(employeeId, {
        droits_id: Number(selectedRole),
        label: ROLE_LABELS[Number(selectedRole)],
      });
      setSousComptes((prev) => [...prev, newSc]);
      setSelectedRole("");
      toast.success(`Sous-compte "${ROLE_LABELS[Number(selectedRole)]}" ajouté avec succès.`);
      await refreshSessionIfSelf();
    } catch (error: any) {
      const msg = error?.data?.error || "Impossible d'ajouter le sous-compte. Veuillez réessayer.";
      toast.error(msg);
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await usersApi.deleteSousCompte(employeeId, deleteTarget.id);
      setSousComptes((prev) => prev.filter((sc) => sc.id !== deleteTarget.id));
      toast.success(`Sous-compte "${deleteTarget.label || ROLE_LABELS[deleteTarget.droits_id]}" supprimé.`);
      await refreshSessionIfSelf();
    } catch (error: any) {
      const msg = error?.data?.error || "Impossible de supprimer le sous-compte. Veuillez réessayer.";
      toast.error(msg);
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <UserCog className="h-5 w-5 text-primary" />
            <div>
              <CardTitle className="text-base">Comptes & Rôles</CardTitle>
              <CardDescription className="text-xs">
                Gérer les rôles additionnels de cet employé
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Rôle principal */}
          <div className="flex items-center justify-between p-2 rounded-md border bg-muted/30">
            <div className="flex items-center gap-2">
              <Badge className={ROLE_COLORS[primaryDroitsId || 2]}>
                {ROLE_LABELS[primaryDroitsId || 2] || "Inconnu"}
              </Badge>
              <span className="text-xs text-muted-foreground">Rôle principal</span>
            </div>
          </div>

          {/* Sous-comptes existants */}
          {loading ? (
            <div className="flex items-center justify-center py-2">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            </div>
          ) : (
            sousComptes.map((sc) => (
              <div key={sc.id} className="flex items-center justify-between p-2 rounded-md border">
                <div className="flex items-center gap-2">
                  <Badge className={ROLE_COLORS[sc.droits_id] || ""}>
                    {sc.label || ROLE_LABELS[sc.droits_id] || `Rôle ${sc.droits_id}`}
                  </Badge>
                  <span className="text-xs text-muted-foreground">Sous-compte</span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-destructive hover:text-destructive"
                  onClick={() => setDeleteTarget(sc)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))
          )}

          {/* Ajouter un sous-compte */}
          {availableRoles.length > 0 && (
            <div className="flex gap-2 pt-1">
              <Select value={selectedRole} onValueChange={setSelectedRole}>
                <SelectTrigger className="flex-1 h-8 text-sm">
                  <SelectValue placeholder="Ajouter un rôle..." />
                </SelectTrigger>
                <SelectContent>
                  {availableRoles.map((roleId) => (
                    <SelectItem key={roleId} value={String(roleId)}>
                      {ROLE_LABELS[roleId]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                size="sm"
                className="h-8 gap-1"
                disabled={!selectedRole || adding}
                onClick={handleAdd}
              >
                {adding ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ShieldPlus className="h-3.5 w-3.5" />
                )}
                Ajouter
              </Button>
            </div>
          )}

          {availableRoles.length === 0 && sousComptes.length > 0 && (
            <p className="text-xs text-muted-foreground text-center pt-1">
              Tous les rôles disponibles sont déjà assignés.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Dialog de confirmation de suppression */}
      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce sous-compte ?</AlertDialogTitle>
            <AlertDialogDescription>
              Le rôle &quot;{deleteTarget?.label || ROLE_LABELS[deleteTarget?.droits_id || 0]}&quot; sera
              retiré de cet employé. Il ne pourra plus se connecter avec ce rôle.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
