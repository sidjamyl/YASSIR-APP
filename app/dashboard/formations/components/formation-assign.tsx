import { useEffect, useState } from "react";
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
import { Formation, Utilisateur, Mobilite, FormationAssignee } from "@/lib/types";
import { usersApi, mobilitesApi, formationsAssigneesApi, formationsApi } from "@/lib/api-utils";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/components/ui/command";
import { Check, ChevronsUpDown, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface FormationAssignProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  formation: Formation | null;
}

interface EmployeeWithDetails extends Utilisateur {
  currentMobilite?: {
    id: number;
    poste_id: number;
    poste?: {
      id: number;
      nom: string;
    };
  };
  assignedFormations?: number[];
}

export default function FormationAssign({
  open,
  onOpenChange,
  onSuccess,
  formation
}: FormationAssignProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [allEmployees, setAllEmployees] = useState<EmployeeWithDetails[]>([]);
  const [eligibleEmployees, setEligibleEmployees] = useState<EmployeeWithDetails[]>([]);
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [employeesPopoverOpen, setEmployeesPopoverOpen] = useState(false);

  useEffect(() => {
    if (open && formation) {
      fetchEmployeesWithDetails();
      setSelectedEmployeeIds([]);
    }
  }, [open, formation]);

  // Fetch employees with their current mobilité and already assigned formations
  const fetchEmployeesWithDetails = async () => {
    setLoading(true);
    try {
      // Fetch all employees
      const employees = await usersApi.getAll();
      const onlyEmployees = employees.filter(user => user.droits_id === 2);
      
      // Collect all employee IDs
      const employeeIds = onlyEmployees.map(emp => emp.id);
      
      // Fetch current mobilités for all employees
      const mobilites = await mobilitesApi.getCurrentByUsers(employeeIds);

      // Fetch assigned formations for all employees
      const assignedFormations = await formationsAssigneesApi.getByUsers(employeeIds);
      
      // Map mobilités and assigned formations to employees
      const employeesWithDetails = onlyEmployees.map(employee => {
        // Find current mobilité for this employee
        const currentMobilite = mobilites.find((m: Mobilite & { utilisateur_id: number }) => m.utilisateur_id === employee.id);
        
        // Find all formations assigned to this employee
        interface FormationAssignment {
          utilisateur_id: number;
          formation_id: number;
        }

        const employeeAssignedFormations: number[] = assignedFormations
          .filter((af: FormationAssignment) => af.utilisateur_id === employee.id)
          .map((af: FormationAssignment) => af.formation_id);
        
        return {
          ...employee,
          currentMobilite,
          assignedFormations: employeeAssignedFormations
        };
      });
      
      setAllEmployees(employeesWithDetails);
      
      // Filter eligible employees based on formation
      filterEligibleEmployees(employeesWithDetails, formation);
    } catch (error) {
      console.error("Error fetching employees with details:", error);
      toast.error("Impossible de charger la liste des employés éligibles pour cette formation. Veuillez actualiser la page.");
    } finally {
      setLoading(false);
    }
  };

  // Filter employees based on formation eligibility criteria
  const filterEligibleEmployees = (employees: EmployeeWithDetails[], formation: Formation | null) => {
    if (!formation) {
      setEligibleEmployees([]);
      return;
    }

    // Filter employees who haven't already been assigned this formation
    const notAssignedFilter = employees.filter(employee => 
      !employee.assignedFormations?.includes(formation.id)
    );

    // For generic formations, all employees who don't already have it are eligible
    if (formation.generique) {
      setEligibleEmployees(notAssignedFilter);
      return;
    }

    // For specific formations, only employees with matching current position are eligible
    // First, get all postes associated with this formation
    const getFormationPostes = async () => {
      try {
        const formationPostes = await formationsApi.getPostes(formation.id);
        interface FormationPoste {
          poste_id: number;
          formation_id: number;
        }

        const posteIds: number[] = formationPostes.map((fp: FormationPoste) => fp.poste_id);

        // Filter employees who have current mobilité matching any of the formation's postes
        const matchingPositionFilter = notAssignedFilter.filter(employee => 
          employee.currentMobilite && 
          posteIds.includes(employee.currentMobilite.poste_id)
        );

        setEligibleEmployees(matchingPositionFilter);
      } catch (error) {
        console.error("Error fetching formation postes:", error);
        toast.error("Le filtrage des employés éligibles a échoué. Veuillez réessayer.");
        setEligibleEmployees([]);
      }
    };

    getFormationPostes();
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (selectedEmployeeIds.length === 0 || !formation) {
      toast.error("Veuillez sélectionner au moins un employé");
      return;
    }

    setIsSubmitting(true);

    try {
      // Create promises for all assignments
      const assignmentPromises = selectedEmployeeIds.map(employeeId => {
        // Find employee's current mobilité
        const employee = allEmployees.find(e => e.id === employeeId);
        const mobiliteId = employee?.currentMobilite?.id;
        
        if (!mobiliteId) {
          return Promise.resolve({
            success: false,
            employeeId,
            error: "Aucune mobilité active trouvée pour cet employé"
          });
        }

        return formationsAssigneesApi.create({
          utilisateur_id: employeeId,
          formation_id: formation.id,
          mobilite_id: mobiliteId,
          date_assignation: new Date().toISOString()
        }).then((data) => {
          return { success: true, employeeId, data };
        }).catch((error) => {
          return {
            success: false,
            employeeId,
            error: error.data?.error || error.message || "Erreur inconnue"
          };
        });
      });
      
      // Execute all assignments and collect results
      const results = await Promise.all(assignmentPromises);
      
      // Count successes and failures
      const successful = results.filter(r => r.success).length;
      const failed = results.filter(r => !r.success) as Array<{ success: false; employeeId: number; error: string }>;
      
      if (failed.length > 0) {
        console.error("Assignment failures:", failed);
        
        if (selectedEmployeeIds.length === 1) {
          toast.error(failed[0].error);
        } else {
          toast.warning(
            `${successful} assignation(s) réussie(s), ${failed.length} échec(s).`
          );
        }
      } else {
        toast.success(`Formation assignée à ${successful} employé${successful > 1 ? 's' : ''} avec succès`);
      }
      
      if (successful > 0) {
        onOpenChange(false);
        onSuccess();
      }
      
      setSelectedEmployeeIds([]);
    } catch (error) {
      console.error("Error assigning formation:", error);
      toast.error("L'assignation de la formation aux employés a échoué. Veuillez réessayer.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Assigner la formation à des employés</DialogTitle>
          <DialogDescription>
            {formation && (
              <span>
                Sélectionnez un ou plusieurs employés pour leur assigner la formation "{formation.nom}"
              </span>
            )}
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleAssign}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Employés éligibles</Label>
              
              {eligibleEmployees.length === 0 && !loading ? (
                <div className="border rounded-md p-3 bg-muted/30 text-center">
                  <AlertCircle className="h-5 w-5 mx-auto mb-2 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    Aucun employé éligible trouvé pour cette formation.
                  </p>
                </div>
              ) : (
                <Popover open={employeesPopoverOpen} onOpenChange={setEmployeesPopoverOpen}>
                  <PopoverTrigger asChild>
                    <Button 
                      variant="outline" 
                      role="combobox"
                      aria-expanded={employeesPopoverOpen}
                      className="w-full justify-between"
                      type="button"
                      disabled={loading || eligibleEmployees.length === 0}
                    >
                      {selectedEmployeeIds.length > 0
                        ? `${selectedEmployeeIds.length} employé${selectedEmployeeIds.length > 1 ? 's' : ''} sélectionné${selectedEmployeeIds.length > 1 ? 's' : ''}`
                        : loading 
                          ? "Chargement..." 
                          : eligibleEmployees.length === 0 
                            ? "Aucun employé éligible" 
                            : "Sélectionner des employés éligibles"}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[300px] p-0">
                    <Command>
                      <CommandInput placeholder="Rechercher un employé..." />
                      <CommandEmpty>Aucun employé éligible trouvé.</CommandEmpty>
                      <CommandGroup className="max-h-[200px] overflow-auto">
                        {eligibleEmployees.map((employee) => (
                          <CommandItem
                            key={employee.id}
                            value={`${employee.prenom} ${employee.nom} (${employee.matricule})`}
                            onSelect={() => {
                              setSelectedEmployeeIds((current) => {
                                if (current.includes(employee.id)) {
                                  return current.filter((id) => id !== employee.id);
                                } else {
                                  return [...current, employee.id];
                                }
                              });
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                selectedEmployeeIds.includes(employee.id)
                                  ? "opacity-100"
                                  : "opacity-0"
                              )}
                            />
                            {employee.prenom} {employee.nom} 
                            <span className="ml-1 text-xs opacity-70">
                              {employee.currentMobilite?.poste?.nom && `(${employee.currentMobilite.poste.nom})`}
                            </span>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </Command>
                  </PopoverContent>
                </Popover>
              )}
              
              {selectedEmployeeIds.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {selectedEmployeeIds.map(employeeId => {
                    const employee = eligibleEmployees.find(e => e.id === employeeId);
                    return employee ? (
                      <Badge key={employee.id} variant="outline" className="mr-1">
                        {employee.prenom} {employee.nom}
                        <button 
                          type="button"
                          className="ml-1 hover:text-destructive"
                          onClick={() => setSelectedEmployeeIds(ids => ids.filter(id => id !== employeeId))}
                        >
                          ×
                        </button>
                      </Badge>
                    ) : null;
                  })}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Annuler
            </Button>
            <Button 
              type="submit" 
              disabled={isSubmitting || loading || selectedEmployeeIds.length === 0}
            >
              {isSubmitting ? "Assignation..." : "Assigner"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
