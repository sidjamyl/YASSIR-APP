import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Loader2, Search } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Formation, Mobilite } from "@/lib/types";
import { mobilitesApi, formationsApi, formationsAssigneesApi } from "@/lib/api-utils";

interface AssignFormationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employeeId: number;
  onAssignSuccess: () => void;
}

export default function AssignFormationDialog({
  open,
  onOpenChange,
  employeeId,
  onAssignSuccess
}: AssignFormationDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mobilites, setMobilites] = useState<Mobilite[]>([]);
  const [formations, setFormations] = useState<Formation[]>([]);
  const [filteredFormations, setFilteredFormations] = useState<Formation[]>([]);
  const [selectedMobilite, setSelectedMobilite] = useState<string>("");
  const [selectedFormation, setSelectedFormation] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        // Charger les mobilités de l'employé
        const mobiliteData = await mobilitesApi.getUserMobilites(employeeId);
        setMobilites(mobiliteData);
        
        // Par défaut, sélectionner la mobilité active (sans date_fin)
        const activeMobilite = mobiliteData.find(m => m.date_fin === null);
        if (activeMobilite) {
          setSelectedMobilite(activeMobilite.id.toString());
        }
        
        // Charger toutes les formations
        const formationsData = await formationsApi.getAll();
        setFormations(formationsData);
        setFilteredFormations(formationsData);
      } catch (error) {
        console.error("Error fetching data:", error);
        toast.error("Impossible de charger la liste des formations et mobilités disponibles. Veuillez fermer cette fenêtre et réessayer.");
      } finally {
        setLoading(false);
      }
    };
    
    if (open) {
      fetchData();
    }
  }, [employeeId, open]);
  
  // Filtrer les formations en fonction du terme de recherche
  useEffect(() => {
    if (searchTerm.trim() === "") {
      setFilteredFormations(formations);
    } else {
      const term = searchTerm.toLowerCase();
      const filtered = formations.filter(formation => 
        formation.nom.toLowerCase().includes(term) || 
        formation.description.toLowerCase().includes(term)
      );
      setFilteredFormations(filtered);
    }
  }, [searchTerm, formations]);
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedMobilite) {
      toast.error("Veuillez sélectionner une mobilité");
      return;
    }
    
    if (!selectedFormation) {
      toast.error("Veuillez sélectionner une formation");
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      await formationsAssigneesApi.create({
        utilisateur_id: employeeId,
        formation_id: parseInt(selectedFormation),
        mobilite_id: parseInt(selectedMobilite),
        date_assignation: new Date().toISOString(),
      });

      toast.success("Formation assignée avec succès");
      onAssignSuccess();
      onOpenChange(false);

      // Réinitialiser le formulaire
      setSelectedFormation("");
      setSearchTerm("");
    } catch (error: any) {
      const errorMessage = error?.data?.error || (error instanceof Error ? error.message : "");
      if (errorMessage.includes("already assigned")) {
        toast.error("Cette formation est déjà assignée à cet employé");
      } else {
        console.error("Error assigning formation:", error);
        toast.error(`${errorMessage || "Une erreur technique est survenue lors de l'assignation. Veuillez réessayer."}`);
      }
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Assigner une formation</DialogTitle>
          <DialogDescription>
            Sélectionnez la formation à assigner à l'employé
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="mobilite">Mobilité associée</Label>
              <Select 
                value={selectedMobilite} 
                onValueChange={setSelectedMobilite}
                disabled={loading || isSubmitting}
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner une mobilité" />
                </SelectTrigger>
                <SelectContent>
                  {mobilites.map(mobilite => (
                    <SelectItem 
                      key={mobilite.id} 
                      value={mobilite.id.toString()}
                    >
                      {mobilite.poste?.nom || "Poste inconnu"} 
                      {!mobilite.date_fin ? " (actuel)" : ""} - 
                      {new Date(mobilite.date_debut).toLocaleDateString("fr-FR")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="search">Rechercher une formation</Label>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="Rechercher par nom ou description..."
                  className="pl-9"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="formation">Formation</Label>
              <Select 
                value={selectedFormation} 
                onValueChange={setSelectedFormation}
                disabled={loading || isSubmitting}
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionner une formation" />
                </SelectTrigger>
                <SelectContent>
                  {filteredFormations.map(formation => (
                    <SelectItem 
                      key={formation.id} 
                      value={formation.id.toString()}
                    >
                      {formation.nom}
                      {formation.obligatoire ? " (obligatoire)" : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {filteredFormations.length === 0 && (
                <p className="text-sm text-muted-foreground mt-1">
                  Aucune formation ne correspond à votre recherche
                </p>
              )}
            </div>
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
              disabled={!selectedMobilite || !selectedFormation || isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Assignation...
                </>
              ) : (
                "Assigner"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
