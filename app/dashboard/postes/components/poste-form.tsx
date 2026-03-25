"use client";

import { useState, useEffect } from "react";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Poste } from "@/lib/types";
import { handleCatchError } from "@/lib/toast-utils";
import { postesApi } from "@/lib/api-utils";

interface PosteFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  editingPoste?: Poste | null;
}

export default function PosteForm({
  open,
  onOpenChange,
  onSuccess,
  editingPoste,
}: PosteFormProps) {
  const isEditing = !!editingPoste;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    nom: "",
    description: ""
  });

  useEffect(() => {
    if (editingPoste) {
      setFormData({
        nom: editingPoste.nom,
        description: editingPoste.description || ""
      });
    } else {
      setFormData({
        nom: "",
        description: ""
      });
    }
  }, [editingPoste, open]);

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (isEditing) {
        await postesApi.update(editingPoste.id, formData);
      } else {
        await postesApi.create(formData);
      }

      toast.success(isEditing ? "Poste modifié avec succès" : "Poste créé avec succès");
      onOpenChange(false);
      onSuccess();

      // Reset form
      setFormData({
        nom: "",
        description: ""
      });
    } catch (error) {
      handleCatchError(error, `La ${isEditing ? 'modification' : 'création'} du poste a échoué`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Modifier le poste" : "Ajouter un poste"}
          </DialogTitle>
          <DialogDescription>
            {isEditing 
              ? "Modifiez les détails du poste existant." 
              : "Ajoutez un nouveau poste à l'entreprise."
            }
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="nom">Nom du poste</Label>
              <Input
                id="nom"
                value={formData.nom}
                onChange={(e) => handleChange("nom", e.target.value)}
                placeholder="Nom du poste"
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="description">Description (optionnelle)</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleChange("description", e.target.value)}
                placeholder="Description du poste"
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting 
                ? (isEditing ? "Modification..." : "Création...") 
                : (isEditing ? "Modifier" : "Créer")
              }
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

