"use client";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Pencil } from "lucide-react";
import { Partenaire } from "@/lib/types";
import { partenairesApi } from "@/lib/api-utils";
import { toast } from "sonner";
import { handleCatchError } from "@/lib/toast-utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const emptyForm = {
  nom: "",
  type: "entreprise",
  description: "",
  rc: "",
  nif: "",
  nis: "",
  rib: "",
};

export default function PartenairesPage() {
  const [partenaires, setPartenaires] = useState<Partenaire[]>([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingPartenaire, setEditingPartenaire] = useState<Partenaire | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [loading, setLoading] = useState(false);
  const [partenaireToDelete, setPartenaireToDelete] = useState<Partenaire | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const isEditing = !!editingPartenaire;

  const fetchPartenaires = async () => {
    setLoading(true);
    setPartenaires(await partenairesApi.getAll());
    setLoading(false);
  };

  useEffect(() => {
    fetchPartenaires();
  }, []);

  const openAddDialog = () => {
    setEditingPartenaire(null);
    setForm({ ...emptyForm });
    setOpenDialog(true);
  };

  const openEditDialog = (p: Partenaire) => {
    setEditingPartenaire(p);
    setForm({
      nom: p.nom,
      type: p.type,
      description: p.description || "",
      rc: p.rc || "",
      nif: p.nif || "",
      nis: p.nis || "",
      rib: p.rib || "",
    });
    setOpenDialog(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isEditing) {
      try {
        await partenairesApi.update(editingPartenaire!.id, form);
        toast.success("Le partenaire a été modifié avec succès");
        setOpenDialog(false);
        setForm({ ...emptyForm });
        setEditingPartenaire(null);
        fetchPartenaires();
      } catch (error) {
        handleCatchError(error, "La modification du partenaire a échoué");
      }
    } else {
      try {
        await partenairesApi.create(form);
        toast.success("Le partenaire a été ajouté avec succès");
        setOpenDialog(false);
        setForm({ ...emptyForm });
        fetchPartenaires();
      } catch (error) {
        handleCatchError(error, "L'ajout du partenaire a échoué");
      }
    }
  };

  const handleDeleteClick = (partenaire: Partenaire) => {
    setPartenaireToDelete(partenaire);
    setDeleteConfirmOpen(true);
  };

  const handleDelete = async () => {
    if (!partenaireToDelete) return;
    try {
      await partenairesApi.delete(partenaireToDelete.id);
      toast.success("Le partenaire a été supprimé avec succès");
      fetchPartenaires();
    } catch (error) {
      handleCatchError(error, "La suppression du partenaire a échoué");
    } finally {
      setDeleteConfirmOpen(false);
      setPartenaireToDelete(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Partenaires</h1>
        <Button onClick={openAddDialog}>
          <Plus className="mr-2 h-4 w-4" /> Ajouter un partenaire
        </Button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {partenaires.map((p) => (
          <Card key={p.id} className="relative">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div>
                  <CardTitle className="text-xl">{p.nom}</CardTitle>
                  <CardDescription>
                    <Badge variant="outline">{p.type}</Badge>
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {p.description && (
                <div className="mb-3 text-sm">{p.description}</div>
              )}
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm mb-3">
                {p.rc && (
                  <>
                    <span className="text-muted-foreground">RC:</span>
                    <span className="font-medium">{p.rc}</span>
                  </>
                )}
                {p.nif && (
                  <>
                    <span className="text-muted-foreground">NIF:</span>
                    <span className="font-medium">{p.nif}</span>
                  </>
                )}
                {p.nis && (
                  <>
                    <span className="text-muted-foreground">NIS:</span>
                    <span className="font-medium">{p.nis}</span>
                  </>
                )}
                {p.rib && (
                  <>
                    <span className="text-muted-foreground">RIB:</span>
                    <span className="font-medium">{p.rib}</span>
                  </>
                )}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => openEditDialog(p)}>
                  <Pencil className="h-4 w-4 mr-1" /> Modifier
                </Button>
                <Button variant="destructive" size="sm" onClick={() => handleDeleteClick(p)}>
                  <Trash2 className="h-4 w-4 mr-1" /> Supprimer
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent className="sm:max-w-[500px] max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {isEditing ? "Modifier le partenaire" : "Ajouter un partenaire"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="nom">Nom <span className="text-red-500">*</span></Label>
              <Input
                id="nom"
                value={form.nom}
                onChange={e => setForm(f => ({ ...f, nom: e.target.value }))}
                required
              />
            </div>
            <div>
              <Label htmlFor="type">Type</Label>
              <Select
                value={form.type}
                onValueChange={value => setForm(f => ({ ...f, type: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner un type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="entreprise">Entreprise</SelectItem>
                  <SelectItem value="particulier">Particulier</SelectItem>
                  <SelectItem value="autre">Autre</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                placeholder="Description du partenaire"
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="rc">RC (Registre de Commerce)</Label>
                <Input
                  id="rc"
                  value={form.rc}
                  onChange={e => setForm(f => ({ ...f, rc: e.target.value }))}
                  placeholder="N° RC"
                />
              </div>
              <div>
                <Label htmlFor="nif">NIF (N° Identification Fiscale)</Label>
                <Input
                  id="nif"
                  value={form.nif}
                  onChange={e => setForm(f => ({ ...f, nif: e.target.value }))}
                  placeholder="N° NIF"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="nis">NIS (N° Identification Statistique)</Label>
                <Input
                  id="nis"
                  value={form.nis}
                  onChange={e => setForm(f => ({ ...f, nis: e.target.value }))}
                  placeholder="N° NIS"
                />
              </div>
              <div>
                <Label htmlFor="rib">RIB (Relevé d'Identité Bancaire)</Label>
                <Input
                  id="rib"
                  value={form.rib}
                  onChange={e => setForm(f => ({ ...f, rib: e.target.value }))}
                  placeholder="N° RIB"
                />
              </div>
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">Annuler</Button>
              </DialogClose>
              <Button type="submit">
                {isEditing ? "Mettre à jour" : "Ajouter"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
            <AlertDialogDescription>
              {partenaireToDelete && (
                <>
                  Vous êtes sur le point de supprimer le partenaire{" "}
                  <strong>&quot;{partenaireToDelete.nom}&quot;</strong>.
                  <br /><br />
                  Cette action est irréversible. Toutes les sessions et formations
                  associées à ce partenaire seront également affectées.
                </>
              )}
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
    </div>
  );
}
