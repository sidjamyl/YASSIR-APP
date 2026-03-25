"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Plus, Pencil, Trash2, Users, CalendarDays } from "lucide-react";
import { sessionsApi } from "@/lib/api-utils";
import { Seance, Presence } from "@/lib/types";

interface ManageSeancesProps {
  sessionId: number;
}

export default function ManageSeances({ sessionId }: ManageSeancesProps) {
  const [seances, setSeances] = useState<Seance[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSeance, setEditingSeance] = useState<Seance | null>(null);
  const [formData, setFormData] = useState({ date: "", duree_heures: "6", description: "" });
  const [submitting, setSubmitting] = useState(false);

  // Presence dialog
  const [presenceDialogOpen, setPresenceDialogOpen] = useState(false);
  const [selectedSeance, setSelectedSeance] = useState<Seance | null>(null);
  const [presences, setPresences] = useState<Presence[]>([]);
  const [loadingPresences, setLoadingPresences] = useState(false);
  const [savingPresences, setSavingPresences] = useState(false);

  const loadSeances = async () => {
    try {
      setLoading(true);
      const data = await sessionsApi.getSeances(sessionId);
      setSeances(data);
    } catch (error) {
      console.error("Error loading seances:", error);
      toast.error("Erreur lors du chargement des séances");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSeances();
  }, [sessionId]);

  const handleOpenCreate = () => {
    setEditingSeance(null);
    setFormData({ date: "", duree_heures: "6", description: "" });
    setDialogOpen(true);
  };

  const handleOpenEdit = (seance: Seance) => {
    setEditingSeance(seance);
    const dateStr = new Date(seance.date).toISOString().slice(0, 10);
    setFormData({
      date: dateStr,
      duree_heures: String(seance.duree_heures),
      description: seance.description || "",
    });
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.date || !formData.duree_heures) {
      toast.error("La date et la durée sont obligatoires");
      return;
    }
    setSubmitting(true);
    try {
      const data = {
        date: new Date(formData.date).toISOString(),
        duree_heures: parseFloat(formData.duree_heures),
        description: formData.description || null,
      };

      if (editingSeance) {
        await sessionsApi.updateSeance(sessionId, editingSeance.id, data);
        toast.success("Séance modifiée");
      } else {
        await sessionsApi.createSeance(sessionId, data);
        toast.success("Séance créée");
      }
      setDialogOpen(false);
      loadSeances();
    } catch (error: any) {
      toast.error(error?.data?.error || "Erreur lors de l'enregistrement");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (seanceId: number) => {
    if (!confirm("Supprimer cette séance ? Les présences associées seront aussi supprimées.")) return;
    try {
      await sessionsApi.deleteSeance(sessionId, seanceId);
      toast.success("Séance supprimée");
      loadSeances();
    } catch (error) {
      toast.error("Erreur lors de la suppression");
    }
  };

  // Presence management
  const handleOpenPresences = async (seance: Seance) => {
    setSelectedSeance(seance);
    setPresenceDialogOpen(true);
    setLoadingPresences(true);
    try {
      const presencesData = await sessionsApi.getPresences(sessionId, seance.id);
      setPresences(presencesData);
    } catch (error) {
      toast.error("Erreur lors du chargement des présences");
    } finally {
      setLoadingPresences(false);
    }
  };

  const handleTogglePresence = (inscriptionId: number, present: boolean) => {
    setPresences(prev =>
      prev.map(p =>
        p.inscription_id === inscriptionId ? { ...p, present } : p
      )
    );
  };

  const handleSavePresences = async () => {
    if (!selectedSeance) return;
    setSavingPresences(true);
    try {
      const data = presences.map(p => ({
        inscription_id: p.inscription_id,
        present: p.present,
      }));
      await sessionsApi.updatePresences(sessionId, selectedSeance.id, data);
      toast.success("Présences mises à jour");
      setPresenceDialogOpen(false);
      loadSeances();
    } catch (error) {
      toast.error("Erreur lors de la sauvegarde des présences");
    } finally {
      setSavingPresences(false);
    }
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  // Calculate total hours
  const totalHours = seances.reduce((sum, s) => sum + s.duree_heures, 0);

  if (loading) {
    return (
      <Card>
        <CardContent className="flex justify-center p-8">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5" />
              Gestion des séances
            </CardTitle>
            <CardDescription>
              {seances.length} séance(s) — Total: {totalHours}h
            </CardDescription>
          </div>
          <Button onClick={handleOpenCreate} size="sm">
            <Plus className="mr-2 h-4 w-4" /> Ajouter une séance
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {seances.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            Aucune séance définie pour cette session.
            <br />
            <Button variant="link" onClick={handleOpenCreate}>
              Ajouter la première séance
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>#</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Durée</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Présences</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {seances.map((seance, index) => {
                const totalPresences = seance.presences?.length || 0;
                const presentCount = seance.presences?.filter(p => p.present).length || 0;
                const absentCount = totalPresences - presentCount;

                return (
                  <TableRow key={seance.id}>
                    <TableCell className="font-medium">{index + 1}</TableCell>
                    <TableCell>{formatDate(seance.date)}</TableCell>
                    <TableCell>{seance.duree_heures}h</TableCell>
                    <TableCell className="max-w-xs truncate">{seance.description || "-"}</TableCell>
                    <TableCell>
                      {totalPresences > 0 ? (
                        <div className="flex items-center gap-2">
                          <Badge variant="default" className="bg-green-100 text-green-800">
                            {presentCount} présent(s)
                          </Badge>
                          {absentCount > 0 && (
                            <Badge variant="destructive" className="bg-red-100 text-red-800">
                              {absentCount} absent(s)
                            </Badge>
                          )}
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">Aucune</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => handleOpenPresences(seance)} title="Gérer les présences">
                          <Users className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleOpenEdit(seance)} title="Modifier">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(seance.id)} title="Supprimer" className="text-red-600 hover:text-red-700">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>

      {/* Dialog Créer/Modifier séance */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingSeance ? "Modifier la séance" : "Nouvelle séance"}</DialogTitle>
            <DialogDescription>
              {editingSeance ? "Modifiez les informations de la séance." : "Ajoutez une séance avec sa date et sa durée."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="seance-date">Date *</Label>
              <Input
                id="seance-date"
                type="date"
                value={formData.date}
                onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="seance-duree">Durée (heures) *</Label>
              <Input
                id="seance-duree"
                type="number"
                min="0.5"
                max="24"
                step="0.5"
                value={formData.duree_heures}
                onChange={(e) => setFormData(prev => ({ ...prev, duree_heures: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="seance-desc">Description (optionnel)</Label>
              <Input
                id="seance-desc"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Ex: Introduction théorique, TP pratique..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={submitting}>Annuler</Button>
            <Button onClick={handleSubmit} disabled={submitting}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editingSeance ? "Modifier" : "Créer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Présences */}
      <Dialog open={presenceDialogOpen} onOpenChange={setPresenceDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Présences — {selectedSeance && formatDate(selectedSeance.date)}</DialogTitle>
            <DialogDescription>
              Cochez/décochez pour marquer la présence ou l'absence de chaque inscrit.
            </DialogDescription>
          </DialogHeader>
          {loadingPresences ? (
            <div className="flex justify-center p-8">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : presences.length === 0 ? (
            <div className="text-center py-4 text-muted-foreground">
              Aucune inscription validée pour cette session.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employé</TableHead>
                  <TableHead>Matricule</TableHead>
                  <TableHead className="text-center">Présent</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {presences.map((presence) => (
                  <TableRow key={presence.id || presence.inscription_id}>
                    <TableCell>
                      {presence.inscription?.utilisateur?.prenom} {presence.inscription?.utilisateur?.nom}
                    </TableCell>
                    <TableCell>{presence.inscription?.utilisateur?.matricule}</TableCell>
                    <TableCell className="text-center">
                      <Checkbox
                        checked={presence.present}
                        onCheckedChange={(checked) =>
                          handleTogglePresence(presence.inscription_id, checked as boolean)
                        }
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPresenceDialogOpen(false)}>Annuler</Button>
            <Button onClick={handleSavePresences} disabled={savingPresences || presences.length === 0}>
              {savingPresences && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Enregistrer les présences
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
