import { useEffect, useState } from "react";
import { 
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Formation, Poste } from "@/lib/types";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/components/ui/command";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { handleCatchError } from "@/lib/toast-utils";
import { formationsApi, fetchData } from "@/lib/api-utils";

interface FormationFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  postes: Poste[];
  editingFormation: Formation | null;
}

export default function FormationForm({
  open,
  onOpenChange,
  onSuccess,
  postes,
  editingFormation
}: FormationFormProps) {
  const isEditing = !!editingFormation;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    nom: "",
    description: "",
    obligatoire: false,
    generique: true,
    type: "interne" as "interne" | "externe",
    delai_validation: 7
  });
  
  const [selectedPosteIds, setSelectedPosteIds] = useState<number[]>([]);
  const [postePopoverOpen, setPostePopoverOpen] = useState(false);

  useEffect(() => {
    if (open) {
      if (editingFormation) {
        setFormData({
          nom: editingFormation.nom,
          description: editingFormation.description,
          obligatoire: editingFormation.obligatoire,
          generique: editingFormation.generique,
          type: editingFormation.type || "interne",
          delai_validation: editingFormation.delai_validation ?? 7
        });
        
        const fetchFormationPostes = async () => {
          try {
            const data = await fetchData<any[]>(`/api/formations/${editingFormation.id}/postes`);
            setSelectedPosteIds(data.map((item: any) => item.poste_id));
          } catch (error) {
            // Silently handle postes fetch failure
          }
        };
        
        fetchFormationPostes();
      } else {
        setFormData({
          nom: "",
          description: "",
          obligatoire: false,
          generique: true,
          type: "interne",
          delai_validation: 7
        });
        setSelectedPosteIds([]);
      }
    }
  }, [editingFormation, open]);

  const handleChange = (field: string, value: any) => {
    setFormData(prev => {
      const updated = { ...prev, [field]: value };
      
      if (field === 'generique' && value === true) {
        setSelectedPosteIds([]);
      }
      
      return updated;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.generique && selectedPosteIds.length === 0) {
      toast.error("Veuillez sélectionner au moins un poste pour une formation non générique");
      return;
    }
    
    setIsSubmitting(true);

    try {
      const payload = {
        ...formData,
        posteIds: formData.generique ? [] : selectedPosteIds
      };

      if (isEditing && editingFormation) {
        await formationsApi.update(editingFormation.id, payload);
      } else {
        await formationsApi.create(payload);
      }

      toast.success(isEditing ? "Formation modifiée avec succès" : "Formation créée avec succès");
      onOpenChange(false);
      onSuccess();
    } catch (error) {
      handleCatchError(error, `La ${isEditing ? 'modification' : 'création'} de la formation a échoué`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Modifier la formation" : "Ajouter une formation"}
          </DialogTitle>
          <DialogDescription>
            {isEditing 
              ? "Modifiez les détails de la formation existante." 
              : "Créez une nouvelle formation pour le catalogue."
            }
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="nom">Nom de la formation</Label>
              <Input
                id="nom"
                value={formData.nom}
                onChange={(e) => handleChange("nom", e.target.value)}
                placeholder="Nom de la formation"
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleChange("description", e.target.value)}
                placeholder="Description détaillée de la formation"
                rows={3}
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="type">Type de formation</Label>
              <Select 
                value={formData.type} 
                onValueChange={(value) => handleChange("type", value)}
              >
                <SelectTrigger id="type">
                  <SelectValue placeholder="Sélectionner un type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="interne">Interne</SelectItem>
                  <SelectItem value="externe">Externe</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="delai_validation">Délai de validation (jours)</Label>
              <Input
                id="delai_validation"
                type="number"
                min="1"
                value={formData.delai_validation}
                onChange={e => handleChange("delai_validation", parseInt(e.target.value) || 1)}
                required
              />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="generique"
                checked={formData.generique}
                onCheckedChange={(checked) => 
                  handleChange("generique", checked)
                }
              />
              <Label htmlFor="generique" className="text-sm font-normal cursor-pointer">
                Formation générique (applicable à tous les postes)
              </Label>
            </div>

            {!formData.generique && (
              <div className="grid gap-2">
                <Label>Postes associés</Label>
                <Popover open={postePopoverOpen} onOpenChange={setPostePopoverOpen}>
                  <PopoverTrigger asChild>
                    <Button 
                      variant="outline" 
                      role="combobox"
                      aria-expanded={postePopoverOpen}
                      className="w-full justify-between"
                      type="button"
                    >
                      {selectedPosteIds.length > 0
                        ? `${selectedPosteIds.length} poste(s) sélectionné(s)`
                        : "Sélectionner des postes"}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[300px] p-0">
                    <Command>
                      <CommandInput placeholder="Rechercher un poste..." />
                      <CommandEmpty>Aucun poste trouvé.</CommandEmpty>
                      <CommandGroup className="max-h-[200px] overflow-auto">
                        {postes.map((poste) => (
                          <CommandItem
                            key={poste.id}
                            value={poste.nom}
                            onSelect={() => {
                              setSelectedPosteIds((current) => {
                                if (current.includes(poste.id)) {
                                  return current.filter((id) => id !== poste.id);
                                } else {
                                  return [...current, poste.id];
                                }
                              });
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                selectedPosteIds.includes(poste.id)
                                  ? "opacity-100"
                                  : "opacity-0"
                              )}
                            />
                            {poste.nom}
                            {poste.description && (
                              <span className="ml-2 text-xs text-muted-foreground">
                                ({poste.description})
                              </span>
                            )}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </Command>
                  </PopoverContent>
                </Popover>
                {selectedPosteIds.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {selectedPosteIds.map(posteId => {
                      const poste = postes.find(p => p.id === posteId);
                      return poste ? (
                        <Badge key={poste.id} variant="outline" className="mr-1">
                          {poste.nom}
                          <button 
                            type="button"
                            className="ml-1 hover:text-destructive"
                            onClick={() => setSelectedPosteIds(ids => ids.filter(id => id !== posteId))}
                          >
                            ×
                          </button>
                        </Badge>
                      ) : null;
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center space-x-2">
              <Checkbox
                id="obligatoire"
                checked={formData.obligatoire}
                onCheckedChange={(checked) => 
                  handleChange("obligatoire", checked)
                }
              />
              <Label htmlFor="obligatoire" className="text-sm font-normal cursor-pointer">
                Formation obligatoire
              </Label>
            </div>
          </div>

          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Annuler
            </Button>
            <Button 
              type="submit" 
              disabled={isSubmitting || (!formData.generique && selectedPosteIds.length === 0)}
            >
              {isSubmitting 
                ? "Enregistrement..." 
                : isEditing 
                  ? "Mettre à jour" 
                  : "Créer"
              }
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
