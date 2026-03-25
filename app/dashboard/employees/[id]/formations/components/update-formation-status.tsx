import { useState, useEffect } from "react";
import { toast } from "sonner";
import { AlertTriangle, Loader2 } from "lucide-react";
import { 
  Dialog, DialogContent, DialogDescription, 
  DialogFooter, DialogHeader, DialogTitle 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { 
  Select, SelectContent, SelectItem, 
  SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { FormationAssignee } from "@/lib/types";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { CalendarIcon } from "lucide-react";
import { formationsAssigneesApi } from "@/lib/api-utils";

interface UpdateFormationStatusDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  formation: FormationAssignee | null;
  onSuccess: () => void;
}

export default function UpdateFormationStatusDialog({
  open,
  onOpenChange,
  formation,
  onSuccess
}: UpdateFormationStatusDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    statut: "non_faite",
    date_debut: null as Date | null,
    date_fin: null as Date | null,
    competence_acquise: "en_attente" as "en_attente" | "validee" | "rejetee",
  });

  // Charger les données existantes lorsque la formation change
  useEffect(() => {
    if (formation) {
      setFormData({
        statut: formation.statut,
        date_debut: formation.date_debut ? new Date(formation.date_debut) : null,
        date_fin: formation.date_fin ? new Date(formation.date_fin) : null,
        competence_acquise: formation.competence_acquise,
      });
    }
  }, [formation, open]);

  const handleChange = (field: string, value: any) => {
    setFormData(prev => {
      const updated = { ...prev, [field]: value };

      // Réinitialiser les champs de date si le statut change
      if (field === 'statut') {
        if (value === 'non_faite') {
          updated.date_debut = null;
          updated.date_fin = null;
        } else if (value === 'en_cours' && !updated.date_debut) {
          updated.date_debut = new Date();
          updated.date_fin = null;
        } else if (value === 'completee') {
          // Si on passe à "completee", s'assurer qu'on a les dates
          if (!updated.date_debut) {
            updated.date_debut = new Date();
          }
          if (!updated.date_fin) {
            updated.date_fin = new Date();
          }
        }
      }
      return updated;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formation) {
      return;
    }

    // Validation du formulaire selon le statut sélectionné
    if (formData.statut === 'en_cours' && !formData.date_debut) {
      toast.error("La date de début est requise pour une formation en cours");
      return;
    }

    if (formData.statut === 'completee') {
      if (!formData.date_debut) {
        toast.error("La date de début est requise pour une formation complétée");
        return;
      }
      if (!formData.date_fin) {
        toast.error("La date de fin est requise pour une formation complétée");
        return;
      }
      // Vérifier que date_fin >= date_debut
      if (formData.date_fin < formData.date_debut) {
        toast.error("La date de fin doit être postérieure à la date de début");
        return;
      }
    }

    setIsSubmitting(true);

    try {
      // Préparer les données pour l'API
      const payload: any = { 
        statut: formData.statut,
        competence_acquise: formData.competence_acquise
      };
      if (formData.date_debut) {
        payload.date_debut = formData.date_debut.toISOString();
      }
      if (formData.date_fin) {
        payload.date_fin = formData.date_fin.toISOString();
      }

      // Envoyer la requête de mise à jour
      await formationsAssigneesApi.update(formation.id, payload);

      toast.success("Statut de la formation mis à jour avec succès");
      onSuccess();
      onOpenChange(false); // Fermer le dialog après succès
    } catch (error) {
      console.error("Error updating formation status:", error);
      toast.error(`${error instanceof Error ? error.message : "Une erreur technique est survenue lors de la mise à jour. Veuillez réessayer."}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const statusOptions = [
    { value: "non_faite", label: "Non commencée" },
    { value: "en_cours", label: "En cours" },
    { value: "completee", label: "Complétée" }
  ];

  // Vérification de la période de modification
  const now = new Date();
  let startDate: Date | null = null;
  let canModifyStatus = false;
  let warningMessage = "";

  // Déterminer la date de début de la formation
  if (formation?.session) {
    startDate = new Date(formation.session.date_debut);
  } else if (formation?.date_debut) {
    startDate = new Date(formation.date_debut);
  }

  // On peut modifier si la date actuelle >= date de début
  if (startDate) {
    canModifyStatus = now >= startDate;

    if (!canModifyStatus) {
      const daysUntilStart = Math.ceil((startDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      warningMessage = `La formation n'a pas encore commencé. Vous pourrez modifier le statut à partir du ${format(startDate, "PPP", { locale: fr })} (dans ${daysUntilStart} jour${daysUntilStart > 1 ? 's' : ''}).`;
    }
  } else {
    // Si pas de date de début définie, autoriser la modification
    // (cas des formations assignées manuellement sans session)
    canModifyStatus = true;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Mettre à jour le statut de la formation</DialogTitle>
          <DialogDescription>
            {formation ? (
              <div className="space-y-1">
                <div className="font-medium">{formation.formation?.nom}</div>
                {formation.session && (
                  <div className="text-xs text-muted-foreground">
                    Session: {formation.session.nom} 
                    <br />
                    Du {format(new Date(formation.session.date_debut), "PPP", { locale: fr })} 
                    au {format(new Date(formation.session.date_fin), "PPP", { locale: fr })}
                  </div>
                )}
              </div>
            ) : (
              <span>Chargement...</span>
            )}
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            {/* Modification impossible avant le début */}
            {!canModifyStatus && warningMessage && (
              <div className="p-3 border border-destructive/50 bg-destructive/10 rounded-md text-destructive text-sm">
                <AlertTriangle className="h-4 w-4 inline mr-2" />
                {warningMessage}
              </div>
            )}

            {/* Modification possible pendant et après la formation */}
            {canModifyStatus && startDate && (
              <div className="p-3 border border-green-500/50 bg-green-50 rounded-md text-green-800 text-sm">
                ✅ Vous pouvez modifier le statut de cette formation 
                {now < new Date(formation?.session?.date_fin || formation?.date_fin || now) 
                  ? " (session en cours)"
                  : " (session terminée)"}
              </div>
            )}
            
            <div className="grid gap-2">
              <Label htmlFor="statut">Statut *</Label>
              <Select 
                value={formData.statut} 
                onValueChange={(value) => handleChange("statut", value)}
                disabled={!canModifyStatus || isSubmitting}
              >
                <SelectTrigger id="statut">
                  <SelectValue placeholder="Sélectionner un statut" />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* Date de début (visible pour "en_cours" et "completee") */}
            {(formData.statut === 'en_cours' || formData.statut === 'completee') && (
              <div className="grid gap-2">
                <Label htmlFor="date_debut">
                  Date de début {formData.statut === 'completee' ? '*' : ''}
                </Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      id="date_debut"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !formData.date_debut && "text-muted-foreground"
                      )}
                      disabled={!canModifyStatus || isSubmitting}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {formData.date_debut ? (
                        format(formData.date_debut, "PPP", { locale: fr })
                      ) : (
                        "Sélectionner une date"
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={formData.date_debut || undefined}
                      onSelect={(date) => handleChange("date_debut", date)}
                      initialFocus
                      disabled={(date) => date > now} // Ne pas permettre de dates futures
                    />
                  </PopoverContent>
                </Popover>
              </div>
            )}
            
            {/* Date de fin (visible uniquement pour "completee") */}
            {formData.statut === 'completee' && (
              <div className="grid gap-2">
                <Label htmlFor="date_fin">Date de fin *</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      id="date_fin"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !formData.date_fin && "text-muted-foreground"
                      )}
                      disabled={!canModifyStatus || isSubmitting}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {formData.date_fin ? (
                        format(formData.date_fin, "PPP", { locale: fr })
                      ) : (
                        "Sélectionner une date"
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={formData.date_fin || undefined}
                      onSelect={(date) => handleChange("date_fin", date)}
                      initialFocus
                      disabled={(date) => {
                        // Ne pas permettre de dates futures ni avant la date de début
                        if (date > now) return true;
                        if (formData.date_debut && date < formData.date_debut) return true;
                        return false;
                      }}
                    />
                  </PopoverContent>
                </Popover>
                {formData.date_debut && (
                  <p className="text-xs text-muted-foreground">
                    La date de fin doit être postérieure au {format(formData.date_debut, "PPP", { locale: fr })}
                  </p>
                )}
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Annuler
            </Button>
            <Button 
              type="submit" 
              disabled={!canModifyStatus || isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Mise à jour...
                </>
              ) : (
                "Mettre à jour"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
