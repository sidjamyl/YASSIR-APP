import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Check, X, CalendarPlus, AlertTriangle } from "lucide-react";
import {
  Dialog, DialogContent, DialogDescription,
  DialogFooter, DialogHeader, DialogTitle
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { SessionInscription } from "@/lib/types";
import { formatDateToFr } from "@/lib/utils";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { sessionsApi } from "@/lib/api-utils";

interface ManageInscriptionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  inscription: SessionInscription | null;
  onSuccess: () => void;
}

export default function ManageInscriptionDialog({
  open,
  onOpenChange,
  inscription,
  onSuccess
}: ManageInscriptionDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [action, setAction] = useState<"validate" | "reject" | "convert" | null>(null);

  // Réinitialiser l'état lorsque la modal s'ouvre
  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setAction(null);
    }
    onOpenChange(newOpen);
  };

  // Fonction de rejet
  const handleReject = async () => {
    if (!inscription) return;

    setAction("reject");
    setIsSubmitting(true);

    try {
      await sessionsApi.rejectInscription(inscription.session_id, inscription.id);
      
      toast.success("Inscription rejetée avec succès");
      
      // Fermer le dialog et rafraîchir les données
      handleOpenChange(false);
      onSuccess();
    } catch (error) {
      console.error("Erreur lors du rejet de l'inscription:", error);
      toast.error("Le rejet de l'inscription a échoué. Veuillez réessayer.");
    } finally {
      setIsSubmitting(false);
      setAction(null);
    }
  };

  // Fonction de validation avec conversion en formation
  const handleValidate = async () => {
    if (!inscription) return;

    setAction("convert");
    setIsSubmitting(true);

    try {
      await sessionsApi.validateInscription(inscription.session_id, inscription.id, {
        validee: true,
        convertie_en_formation: true
      });
      
      toast.success("Inscription validée et formation assignée avec succès");
      
      // Fermer le dialog et rafraîchir les données
      handleOpenChange(false);
      onSuccess();
    } catch (error) {
      console.error("Erreur lors de la validation de l'inscription:", error);
      toast.error("La validation de l'inscription a échoué. Veuillez réessayer.");
    } finally {
      setIsSubmitting(false);
      setAction(null);
    }
  };

  // Vérifier si la session est dans le futur
  const isSessionInFuture = inscription?.session
    ? new Date(inscription.session.date_debut) > new Date()
    : false;

  // Vérifier si la session est en cours
  const isSessionInProgress = inscription?.session
    ? new Date(inscription.session.date_debut) <= new Date() && 
      new Date(inscription.session.date_fin) >= new Date()
    : false;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Gérer l'inscription</DialogTitle>
          <DialogDescription>
            {inscription?.session ? (
              <span>
                Session : {inscription.session.nom} (du {formatDateToFr(inscription.session.date_debut)} au {formatDateToFr(inscription.session.date_fin)})
              </span>
            ) : (
              <span>Chargement...</span>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          {isSessionInFuture && (
            <Alert className="mb-4">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Cette session n'a pas encore commencé. Vous pouvez valider l'inscription ou la rejeter.
              </AlertDescription>
            </Alert>
          )}

          {isSessionInProgress && (
            <Alert className="mb-4">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Cette session est en cours. Vous pouvez valider l'inscription ou la rejeter.
              </AlertDescription>
            </Alert>
          )}

          <div className="grid gap-4">
            <div className="flex flex-col gap-4 mt-2">
              {isSubmitting ? (
                <Button disabled className="flex items-center justify-center">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {action === "reject"
                    ? "Rejet en cours..."
                    : action === "convert"
                      ? "Validation en cours..."
                      : "Traitement en cours..."}
                </Button>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    onClick={handleValidate}
                    disabled={isSubmitting}
                    className="flex items-center"
                    variant="default"
                  >
                    <Check className="mr-2 h-4 w-4" />
                    Valider & Assigner
                  </Button>
                  <Button
                    onClick={handleReject}
                    disabled={isSubmitting}
                    className="flex items-center"
                    variant="destructive"
                  >
                    <X className="mr-2 h-4 w-4" />
                    Rejeter l'inscription
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
        
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isSubmitting}
          >
            Annuler
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
