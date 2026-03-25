import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2 } from "lucide-react";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { handleCatchError } from "@/lib/toast-utils";
import { Utilisateur, Poste, TypeRaison, Siege, Categorie } from "@/lib/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usersApi, mobilitesApi, postesApi, siegesApi } from "@/lib/api-utils";
import { useSession } from "next-auth/react";
import bcrypt from "bcryptjs";


interface EmployeeEditFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  employee: Utilisateur;
}

type FormDataType = {
  nom: string;
  prenom: string;
  email: string;
  mot_de_passe: string;
  photo_url: string;
  droits_id: number;
  poste_id: string;
  date_recrutement: string | null;
  date_naissance: string;
  sexe: string;
  categorie_id: string;
  matricule: string;
  actif: boolean;
  raison: TypeRaison;
  siege_id: number;
  manager_id: string;
  manager_date_debut: string;
  date_nouveau_poste: string;
};

const MOBILITY_REASONS: { value: TypeRaison; label: string }[] = [
  { value: "mutation", label: "Mutation" },
  { value: "promotion", label: "Promotion" },
  { value: "retrogradation", label: "Rétrogradation" },
  { value: "reconversion", label: "Reconversion" }
];

export default function EmployeeEditForm({ open, onOpenChange, onSuccess, employee }: EmployeeEditFormProps) {
  const { data: session } = useSession();
  const isManager = session?.user?.droits_id === 3;
  const currentManagerHistoryEntry =
    employee.manager_history?.find((entry) => entry.date_fin === null) ?? null;
  const currentManagerIdValue = employee.manager_id ? employee.manager_id.toString() : "";
  const currentManagerStartDate =
    currentManagerHistoryEntry?.date_debut
      ? new Date(currentManagerHistoryEntry.date_debut).toISOString().split("T")[0]
      : new Date().toISOString().split("T")[0];
  const todayDate = new Date().toISOString().split("T")[0];
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<FormDataType>({
    nom: "",
    prenom: "",
    email: "",
    mot_de_passe: "",
    photo_url: "",
    droits_id: 2,
    poste_id: "",
    date_recrutement: null,
    date_naissance: "",
    sexe: "",
    categorie_id: "",
    matricule: "",
    actif: true,
    raison: "mutation",
    siege_id: employee.siege_id || 1,
    manager_id: "",
    manager_date_debut: currentManagerStartDate,
    date_nouveau_poste: new Date().toISOString().split('T')[0],
  });
  const [postes, setPostes] = useState<Poste[]>([]);
  const [loadingPostes, setLoadingPostes] = useState(false);
  const [currentPosteId, setCurrentPosteId] = useState<string | null>(null);
  const [currentMobiliteId, setCurrentMobiliteId] = useState<number | null>(null);
  const [reasonRequired, setReasonRequired] = useState(false);
  const [managers, setManagers] = useState<Utilisateur[]>([]);
  const [sieges, setSieges] = useState<Siege[]>([]);
  const [categories, setCategories] = useState<Categorie[]>([]);
  
  useEffect(() => {
    // Fetch positions
    const fetchPostes = async () => {
      setLoadingPostes(true);
      try {
        const data = await postesApi.getAll();
        setPostes(data);
      } catch (error) {
        console.error("Error fetching positions:", error);
        toast.error("Impossible de charger la liste des postes. Veuillez actualiser la page.");
      } finally {
        setLoadingPostes(false);
      }
    };

    // Get employee's current position
    const fetchCurrentPosition = async () => {
      try {
        const mobilites = await mobilitesApi.getUserMobilites(employee.id);
        
        // Get the active mobility (with no end date)
        const activeMobilite = mobilites.find(m => m.date_fin === null);
        
        if (activeMobilite) {
          setCurrentPosteId(activeMobilite.poste_id.toString());
          setCurrentMobiliteId(activeMobilite.id);
          setFormData(prev => ({
            ...prev,
            poste_id: activeMobilite.poste_id.toString()
          }));
        } else {
          setCurrentPosteId(null);
          setCurrentMobiliteId(null);
        }
      } catch (error) {
        console.error("Error fetching current position:", error);
      }
    };

    // Fetch managers (droits_id = 3)
    const fetchManagers = async () => {
      try {
        const data = await usersApi.getAll();
        setManagers(data.filter((u: Utilisateur) => u.droits_id === 3));
      } catch (error) {
        console.error("Erreur lors du chargement des managers:", error);
      }
    };

    // Fetch sieges
    const fetchSieges = async () => {
      try {
        const data = await siegesApi.getAll();
        setSieges(data);
      } catch (error) {
        console.error("Erreur lors du chargement des sièges:", error);
      }
    };

    // Fetch categories
    const fetchCategories = async () => {
      try {
        const res = await fetch("/api/categories");
        if (res.ok) {
          const data = await res.json();
          setCategories(data);
        }
      } catch (error) {
        console.error("Erreur lors du chargement des catégories:", error);
      }
    };

    if (open) {
      fetchPostes();
      fetchCurrentPosition();
      fetchManagers();
      fetchSieges();
      fetchCategories();
    }
  }, [employee.id, open]);

  useEffect(() => {
    if (employee && open) {
      // Format date_recrutement for input type="date" if it exists
      const formattedDate = employee.date_recrutement 
        ? new Date(employee.date_recrutement).toISOString().split('T')[0]
        : null;
      

      
        setFormData({
        nom: employee.nom,
        prenom: employee.prenom,
        email: employee.email,
        mot_de_passe: "",
        photo_url: employee.photo_url || "",
        droits_id: employee.droits_id || 2,
        poste_id: currentPosteId || "",
        date_recrutement: formattedDate,
        date_naissance: employee.date_naissance ? new Date(employee.date_naissance).toISOString().split('T')[0] : "",
        sexe: employee.sexe || "",
        categorie_id: employee.categorie_id ? employee.categorie_id.toString() : "",
        matricule: employee.matricule || "",
        actif: employee.actif !== false,
        raison: "mutation",
        siege_id: employee.siege_id || 1,
        manager_id: employee.manager_id ? employee.manager_id.toString() : "",
        manager_date_debut: currentManagerStartDate,
        date_nouveau_poste: new Date().toISOString().split('T')[0],
      });
    }

  }, [employee, currentPosteId, open, currentManagerStartDate]);

  useEffect(() => {
    // Fix the type issue by ensuring we return a boolean
    const posteChanged = Boolean(
      formData.poste_id && 
      formData.poste_id !== currentPosteId && 
      formData.poste_id !== "remove_position"
    );
    
    setReasonRequired(posteChanged);
  }, [formData.poste_id, currentPosteId]);

  const handleChange = (field: keyof FormDataType, value: string | number | boolean | null) => {
    setFormData(prev => ({ 
      ...prev, 
      [field]: value 
    }));
  };

  const handleManagerChange = (value: string) => {
    const normalizedValue = value === "NO_MANAGER" ? "" : value;

    setFormData((prev) => ({
      ...prev,
      manager_id: normalizedValue,
      manager_date_debut:
        normalizedValue && normalizedValue !== currentManagerIdValue
          ? todayDate
          : currentManagerStartDate,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Vérifier que la raison est spécifiée si nécessaire
    if (reasonRequired && (!formData.raison || formData.raison.trim() === "")) {
      toast.error("Veuillez spécifier une raison pour le changement de poste");
      return;
    }

    // Validation côté client du mot de passe
    if (formData.mot_de_passe && formData.mot_de_passe.trim() !== "") {
      if (formData.mot_de_passe.length < 8) {
        toast.error("Le mot de passe doit faire au moins 8 caractères");
        return;
      }
    }
    
    setIsSubmitting(true);

    try {
     const { raison, poste_id, manager_id, manager_date_debut, date_nouveau_poste, ...restUserData } = formData;
     const nextManagerId =
      formData.droits_id === 2 || formData.droits_id === 3
        ? formData.manager_id
          ? parseInt(formData.manager_id, 10)
          : null
        : null;
     const managerChanged = nextManagerId !== (employee.manager_id ?? null);
     const managerDateChanged =
      nextManagerId !== null && manager_date_debut !== currentManagerStartDate;

    // Créer un objet sans le mot de passe par défaut
    const updatePayload: any = {
      ...restUserData,
      manager_id: nextManagerId,
      date_naissance: formData.date_naissance ? `${formData.date_naissance}T00:00:00.000Z` : null,
      sexe: formData.sexe || null,
      categorie_id: formData.categorie_id ? parseInt(formData.categorie_id, 10) : null,
    };

      if ((managerChanged || managerDateChanged) && nextManagerId) {
        updatePayload.manager_date_debut = manager_date_debut
          ? `${manager_date_debut}T00:00:00.000Z`
          : new Date().toISOString();
      }

      if (formData.mot_de_passe &&formData.mot_de_passe.trim() !== "") {
      updatePayload.mot_de_passe = formData.mot_de_passe;
      }

     if (!formData.mot_de_passe || formData.mot_de_passe.trim() === "") {
      delete updatePayload.mot_de_passe;
}   

    await usersApi.update(employee.id, updatePayload);

      // Mettre à jour la date_debut de la mobilité actuelle si date_recrutement a changé
      if (formData.date_recrutement && currentMobiliteId && formData.poste_id === currentPosteId) {
        try {
          await mobilitesApi.update(currentMobiliteId, {
            date_debut: `${formData.date_recrutement}T00:00:00.000Z`,
          });
        } catch (error) {
          console.error("Error updating mobility date:", error);
        }
      }

      // Gérer la mobilité
      if (poste_id) {
        if (poste_id === "remove_position" && currentPosteId) {
          // Terminer la mobilité actuelle sans en créer une nouvelle
          try {
            await mobilitesApi.endCurrent(employee.id, {
              date_fin: new Date().toISOString()
            });
          } catch (error) {
            console.error("Error ending mobility:", error);
            toast.error("La suppression du poste actuel a échoué. Veuillez réessayer ou contacter l'administrateur.");
          }
        } else if (poste_id !== currentPosteId && poste_id !== "remove_position") {
          // Créer une nouvelle mobilité avec la raison et la date spécifiées
          const dateDebutISO = date_nouveau_poste
            ? `${date_nouveau_poste}T00:00:00.000Z`
            : new Date().toISOString();
          await mobilitesApi.create({
            utilisateur_id: employee.id,
            poste_id: parseInt(poste_id),
            date_debut: dateDebutISO,
            raison
          });
        }
      }

      toast.success("Employé mis à jour avec succès");
      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      console.error("Error updating employee:", error);
      
      // Vérifier les erreurs spécifiques de conflit (409)
      if (error?.status === 409) {
        const msg = error?.data?.error || "";
        if (msg.toLowerCase().includes("matricule")) {
          toast.error("Ce matricule est déjà utilisé par un autre employé");
        } else if (msg.toLowerCase().includes("email")) {
          toast.error("Cet email est déjà utilisé par un autre employé");
        } else {
          toast.error(msg || "Un conflit a été détecté");
        }
      } else {
        handleCatchError(error, "La mise à jour de l'employé a échoué");
      }
    } finally {
      setIsSubmitting(false);
    }

    
  };

  const managerSelectionChanged = formData.manager_id !== currentManagerIdValue;
  const canEditCurrentManagerDate = !managerSelectionChanged && Boolean(formData.manager_id);
  const canEditNewManagerDate = managerSelectionChanged && Boolean(formData.manager_id);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[525px] h-auto max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Modifier l'employé</DialogTitle>
          <DialogDescription>
            Modifiez les informations de l'employé ci-dessous.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <Tabs defaultValue="info" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="info">Informations</TabsTrigger>
              <TabsTrigger value="poste">Poste & Droits</TabsTrigger>
            </TabsList>

            <TabsContent value="info" className="space-y-3 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="prenom">Prénom</Label>
                  <Input 
                    id="prenom" 
                    value={formData.prenom} 
                    onChange={e => handleChange("prenom", e.target.value)} 
                    required 
                  />
                </div>
                <div>
                  <Label htmlFor="nom">Nom</Label>
                  <Input 
                    id="nom" 
                    value={formData.nom} 
                    onChange={e => handleChange("nom", e.target.value)} 
                    required 
                  />
                </div>
              </div>
              
              <div>
                <Label htmlFor="email">Email</Label>
                <Input 
                  id="email" 
                  type="email" 
                  value={formData.email} 
                  onChange={e => handleChange("email", e.target.value)} 
                  required 
                />
              </div>

               <div>
                <Label htmlFor="mot_de_passe">Mot de passe</Label>
                <Input 
                  id="mot_de_passe" 
                  type="password" 
                  value={formData.mot_de_passe }
                  onChange={e => handleChange("mot_de_passe", e.target.value)} 
                  placeholder="Laisser vide pour ne pas modifier"
                />
              </div>
              
              <div>
                <Label htmlFor="matricule">Matricule</Label>
                <Input
                  id="matricule"
                  value={formData.matricule}
                  onChange={e => handleChange("matricule", e.target.value)}
                  required
                  disabled={isManager}
                />
                {isManager && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Seul un administrateur peut modifier le matricule
                  </p>
                )}
              </div>
              
              <div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="date_recrutement">Date de recrutement du poste actuel</Label>
                  <Button 
                    type="button" 
                    variant="ghost" 
                    size="sm" 
                    className="text-xs h-6"
                    onClick={() => handleChange("date_recrutement", null)}
                  >
                     modifier
                  </Button>
                </div>
                <Input 
                  id="date_recrutement" 
                  type="date" 
                  value={formData.date_recrutement || ''} 
                  onChange={e => handleChange("date_recrutement", e.target.value)}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {formData.date_recrutement === null ? 
                    "La date de recrutement ne sera pas modifiée" : 
                    "Cliquez sur 'Ne pas modifier' pour conserver la date actuelle"}
                </p>
              </div>

              <div>
                <Label htmlFor="siege">Siège social</Label>
                <Select
                  value={formData.siege_id.toString()}
                  onValueChange={value => handleChange("siege_id", parseInt(value))}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner un siège" />
                  </SelectTrigger>
                  <SelectContent>
                    {sieges.map((siege : any) => (
                      <SelectItem key={siege.id} value={siege.id.toString()}>
                        {siege.nom}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="date_naissance">Date de naissance</Label>
                  <Input 
                    id="date_naissance" 
                    type="date" 
                    value={formData.date_naissance} 
                    onChange={e => handleChange("date_naissance", e.target.value)} 
                  />
                </div>
                <div>
                  <Label htmlFor="sexe">Sexe</Label>
                  <Select
                    value={formData.sexe}
                    onValueChange={value => handleChange("sexe", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Non spécifié" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="M">Masculin</SelectItem>
                      <SelectItem value="F">Féminin</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {categories.length > 0 && (
                <div>
                  <Label htmlFor="categorie_id">Catégorie (optionnel)</Label>
                  <Select
                    value={formData.categorie_id}
                    onValueChange={value => handleChange("categorie_id", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Aucune catégorie" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id.toString()}>
                          {cat.nom}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </TabsContent>

            <TabsContent value="poste" className="space-y-3 mt-4">
              <div>
                <Label htmlFor="droits_id">Type de compte</Label>
                <Select 
                  value={formData.droits_id.toString()} 
                  onValueChange={value => handleChange("droits_id", parseInt(value))}
                  disabled={isManager} // Les managers ne peuvent pas changer le type
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner un type" />
                  </SelectTrigger>
                  <SelectContent>
                    {!isManager && <SelectItem value="1">Admin</SelectItem>}
                    <SelectItem value="2">Employé</SelectItem>
                    {!isManager && <SelectItem value="3">Manager</SelectItem>}
                  </SelectContent>
                </Select>
                {isManager && (
                  <p className="text-sm text-muted-foreground mt-1">
                    En tant que manager, vous ne pouvez modifier que des employés
                  </p>
                )}
              </div>
              
              
              
              <div className="grid gap-2">
                <Label htmlFor="poste">Poste</Label>
                <Select
                  value={formData.poste_id}
                  onValueChange={(value) => handleChange("poste_id", value)}
                  disabled={loadingPostes}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={loadingPostes ? "Chargement des postes..." : "Sélectionner un poste"} />
                  </SelectTrigger>
                  <SelectContent>
                    {currentPosteId && (
                      <SelectItem value="remove_position">Retirer le poste actuel</SelectItem>
                    )}
                    {postes.map((poste) => (
                      <SelectItem key={poste.id} value={poste.id.toString()}>
                        {poste.nom}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-sm text-muted-foreground">
                  {currentPosteId 
                    ? "Choisir un nouveau poste terminera automatiquement la mobilité actuelle" 
                    : "Sélectionnez un poste pour créer une nouvelle mobilité"}
                </p>
              </div>

              {/* Section de raison de mobilité - obligatoire si on change de poste */}
              {reasonRequired && (
                <div className="grid gap-2 mt-2 p-3 border border-amber-200 bg-amber-50 rounded-md">
                  <Label htmlFor="date_nouveau_poste" className="font-medium">
                    Date du nouveau poste <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="date_nouveau_poste"
                    type="date"
                    value={formData.date_nouveau_poste}
                    onChange={e => handleChange("date_nouveau_poste", e.target.value)}
                    required
                  />
                  <Label htmlFor="raison" className="font-medium mt-2">
                    Raison du changement de poste <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={formData.raison}
                    onValueChange={(value) => handleChange("raison", value as TypeRaison)}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner une raison" />
                    </SelectTrigger>
                    <SelectContent>
                      {MOBILITY_REASONS.map((reason) => (
                        <SelectItem key={reason.value} value={reason.value}>
                          {reason.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-sm text-muted-foreground mt-1">
                    Une nouvelle mobilité sera créée et l'ancienne sera terminée automatiquement.
                  </p>
                </div>
              )}

              {formData.droits_id === 2 && (
                <div>
                  <Label htmlFor="manager_id">Manager</Label>
                  <Select
                    value={formData.manager_id}
                    onValueChange={handleManagerChange}
                    required
                    disabled={isManager && employee.manager_id === parseInt(session?.user?.id || "0")} // Les managers ne peuvent pas réassigner leurs propres employés
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner un manager" />
                    </SelectTrigger>
                    <SelectContent>
                      {managers.map(manager => (
                        <SelectItem key={manager.id} value={manager.id.toString()}>
                          {manager.prenom} {manager.nom} ({manager.email})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {isManager && employee.manager_id === parseInt(session?.user?.id || "0") && (
                    <p className="text-sm text-muted-foreground mt-1">
                      Cet employé vous est assigné - vous ne pouvez pas changer son manager
                    </p>
                  )}
                  {canEditCurrentManagerDate && (
                    <div className="mt-3">
                      <Label htmlFor="manager_date_debut_current">Date d'affectation du manager actuel</Label>
                      <Input
                        id="manager_date_debut_current"
                        type="date"
                        value={formData.manager_date_debut}
                        onChange={e => handleChange("manager_date_debut", e.target.value)}
                      />
                    </div>
                  )}
                  {canEditNewManagerDate && (
                    <div className="mt-3">
                      <Label htmlFor="manager_date_debut">Date de début du nouveau manager</Label>
                      <Input
                        id="manager_date_debut"
                        type="date"
                        value={formData.manager_date_debut}
                        onChange={e => handleChange("manager_date_debut", e.target.value)}
                      />
                    </div>
                  )}
                </div>
              )}
              {formData.droits_id === 3 && !isManager && (
                <div>
                  <Label htmlFor="manager_id_manager">Manager (optionnel)</Label>
                  <Select
                    value={formData.manager_id || "NO_MANAGER"}
                    onValueChange={handleManagerChange}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Aucun manager" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="NO_MANAGER">Aucun manager</SelectItem>
                      {managers.map(manager => (
                        <SelectItem key={manager.id} value={manager.id.toString()}>
                          {manager.prenom} {manager.nom} ({manager.email})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {canEditCurrentManagerDate && (
                    <div className="mt-3">
                      <Label htmlFor="manager_date_debut_manager_current">Date d'affectation du manager actuel</Label>
                      <Input
                        id="manager_date_debut_manager_current"
                        type="date"
                        value={formData.manager_date_debut}
                        onChange={e => handleChange("manager_date_debut", e.target.value)}
                      />
                    </div>
                  )}
                  {canEditNewManagerDate && (
                    <div className="mt-3">
                      <Label htmlFor="manager_date_debut_manager">Date de début du nouveau manager</Label>
                      <Input
                        id="manager_date_debut_manager"
                        type="date"
                        value={formData.manager_date_debut}
                        onChange={e => handleChange("manager_date_debut", e.target.value)}
                      />
                    </div>
                  )}
                </div>
              )}
            </TabsContent>
          </Tabs>
          
          <DialogFooter className="mt-4">
            <DialogClose asChild>
              <Button type="button" variant="outline">Annuler</Button>
            </DialogClose>
            <Button type="submit" disabled={isSubmitting}>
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
