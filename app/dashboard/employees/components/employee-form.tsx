import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { usersApi, mobilitesApi, postesApi, siegesApi } from "@/lib/api-utils";
import { toast } from "sonner";
import { Utilisateur, Poste, Siege, Categorie } from "@/lib/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSession } from "next-auth/react";
import { handleCatchError } from "@/lib/toast-utils";

interface EmployeeFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export default function EmployeeForm({ open, onOpenChange, onSuccess }: EmployeeFormProps) {
  const { data: session } = useSession();
  const isManager = session?.user?.droits_id === 3;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    nom: "",
    prenom: "",
    email: "",
    mot_de_passe: "",
    matricule: "",
    droits_id: 2,
    date_recrutement: new Date().toISOString().split('T')[0],
    date_naissance: "",
    sexe: "",
    categorie_id: "",
    poste_id: "",
    raison: "premier_poste" as "premier_poste" | "mutation" | "promotion" | "retrogradation" | "reconversion",
    siege_id: 1,
    manager_id: "",
    manager_date_debut: new Date().toISOString().split('T')[0],
  });

  const [postes, setPostes] = useState<Poste[]>([]);
  const [managers, setManagers] = useState<Utilisateur[]>([]);
  const [loadingPostes, setLoadingPostes] = useState(false);
  const [sieges, setSieges] = useState<Siege[]>([]);
  const [categories, setCategories] = useState<Categorie[]>([]);

  useEffect(() => {
    const fetchSieges = async () => {
      try {
        const data = await siegesApi.getAll();
        setSieges(data);
      } catch (error) {
        console.error("Error fetching sieges:", error);
        toast.error("Impossible de charger la liste des sièges. Veuillez actualiser la page.");
      }
    };

    const fetchCategories = async () => {
      try {
        const res = await fetch("/api/categories");
        if (res.ok) {
          const data = await res.json();
          setCategories(data);
        }
      } catch (error) {
        console.error("Error fetching categories:", error);
      }
    };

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

    // Fetch managers (droits_id = 3)
    const fetchManagers = async () => {
      try {
        const data = await usersApi.getAll();
        setManagers(data.filter((u: Utilisateur) => u.droits_id === 3 ));
      } catch (error) {
        console.error("Erreur lors du chargement des managers:", error);
      }
    };

    if (open) {
      fetchSieges();
      fetchCategories();
      fetchPostes();
      fetchManagers();
      // Reset the form when opening
      setFormData({
        nom: "",
        prenom: "",
        email: "",
        mot_de_passe: "",
        matricule: "",
        droits_id: 2,
        date_recrutement: new Date().toISOString().split('T')[0],
        date_naissance: "",
        sexe: "",
        categorie_id: "",
        poste_id: "",
        raison: "premier_poste",
        siege_id: 1, // Reset siège to default value (Oran)
        manager_id: isManager ? session?.user?.id || "NO_MANAGER" : "NO_MANAGER", // Auto-assign si manager
        manager_date_debut: new Date().toISOString().split('T')[0],
      });
    }
  }, [open]);

  const handleChange = (field: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Add this utility function to format dates for Prisma
  const formatDateForPrisma = (dateStr: string): string => {
    if (!dateStr) return new Date().toISOString();
    return dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00.000Z`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (formData.poste_id === "") {
      toast.error("Veuillez sélectionner un poste pour l'employé");
      return;
    }
    
    setIsSubmitting(true);

    try {
      const hasManagerAssignment =
        (formData.droits_id === 2 && (isManager || (formData.manager_id && formData.manager_id !== "NO_MANAGER"))) ||
        (formData.droits_id === 3 && !isManager && formData.manager_id && formData.manager_id !== "NO_MANAGER");

      // Format the date to ISO format with time component
      const userData = {
        ...formData,
        date_recrutement: formatDateForPrisma(formData.date_recrutement),
        date_naissance: formData.date_naissance ? formatDateForPrisma(formData.date_naissance) : null,
        sexe: formData.sexe || null,
        categorie_id: formData.categorie_id ? parseInt(formData.categorie_id, 10) : null,
        manager_id:
          formData.droits_id === 2
            ? formData.manager_id && formData.manager_id !== "NO_MANAGER"
              ? parseInt(formData.manager_id, 10)
              : isManager
              ? parseInt(session?.user?.id || "0", 10)
              : null
            : formData.manager_id && formData.manager_id !== "NO_MANAGER"
            ? parseInt(formData.manager_id, 10)
            : null,
        manager_date_debut: hasManagerAssignment && formData.manager_date_debut
          ? formatDateForPrisma(formData.manager_date_debut)
          : null,
      };
      
      // Create the user first
      const createdUser = await usersApi.create(userData);
      
      // Create a mobility record with the selected position
      // Use the recruitment date as the start date of the first position
      const dateDebutISO = formData.date_recrutement
        ? `${formData.date_recrutement}T00:00:00.000Z`
        : new Date().toISOString();
      await mobilitesApi.create({
        utilisateur_id: createdUser.id,
        poste_id: parseInt(formData.poste_id),
        date_debut: dateDebutISO,
        raison: formData.raison
      });
      
      toast.success("Employé créé avec succès");
      onOpenChange(false);
      onSuccess();
    } catch (error) {
      handleCatchError(error, "La création de l'employé a échoué");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Ajouter un nouvel employé</DialogTitle>
          <DialogDescription>
            Créez un compte pour un nouvel employé avec ses informations de base.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit}>
          <Tabs defaultValue="info" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-4">
              <TabsTrigger value="info">Informations générales</TabsTrigger>
              <TabsTrigger value="poste">Poste & Accès</TabsTrigger>
            </TabsList>
            
            <TabsContent value="info" className="space-y-4">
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
                <Label htmlFor="matricule">Matricule</Label>
                <Input 
                  id="matricule" 
                  value={formData.matricule} 
                  onChange={e => handleChange("matricule", e.target.value)} 
                  required 
                />
              </div>
              
              <div>
                <Label htmlFor="mot_de_passe">Mot de passe</Label>
                <Input 
                  id="mot_de_passe" 
                  type="password" 
                  value={formData.mot_de_passe} 
                  onChange={e => handleChange("mot_de_passe", e.target.value)} 
                  required 
                />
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
                    {sieges.map((siege) => (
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
            
            <TabsContent value="poste" className="space-y-4">
              <div>
                <Label htmlFor="date_recrutement">Date de recrutement</Label>
                <Input 
                  id="date_recrutement" 
                  type="date" 
                  value={formData.date_recrutement} 
                  onChange={e => handleChange("date_recrutement", e.target.value)} 
                  required 
                />
              </div>
              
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
                    {!isManager && <SelectItem value="1">Administrateur</SelectItem>}
                    {!isManager && <SelectItem value="3">Manager</SelectItem>}
                    <SelectItem value="2">Employé</SelectItem>
                  </SelectContent>
                </Select>
                {isManager && (
                  <p className="text-sm text-muted-foreground mt-1">
                    En tant que manager, vous ne pouvez créer que des employés
                  </p>
                )}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="poste">Poste <span className="text-red-500">*</span></Label>
                <Select
                  value={formData.poste_id}
                  onValueChange={(value) => handleChange("poste_id", value)}
                  disabled={loadingPostes}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder={loadingPostes ? "Chargement des postes..." : "Sélectionner un poste"} />
                  </SelectTrigger>
                  <SelectContent>
                    {postes.map((poste) => (
                      <SelectItem key={poste.id} value={poste.id.toString()}>
                        {poste.nom}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-sm text-muted-foreground">
                  Cette sélection créera automatiquement la première mobilité de l'employé
                </p>
              </div>
              
              <div className="grid gap-2">
                <Label htmlFor="raison">Raison de la mobilité</Label>
                <Select
                  value={formData.raison}
                  onValueChange={(value) => handleChange("raison", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner une raison" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="premier_poste">Premier poste</SelectItem>
                    <SelectItem value="mutation">Mutation</SelectItem>
                    <SelectItem value="promotion">Promotion</SelectItem>
                    <SelectItem value="retrogradation">Rétrogradation</SelectItem>
                    <SelectItem value="reconversion">Reconversion</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Champ manager REQUIS pour les employés (droits_id = 2) */}
              {formData.droits_id === 2 && (
                <div>
                  <Label htmlFor="manager_id">Manager <span className="text-red-500">*</span></Label>
                  <Select
                    value={formData.manager_id}
                    onValueChange={value => setFormData(prev => ({ ...prev, manager_id: value }))}
                    required
                    disabled={isManager}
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
                  {isManager && (
                    <p className="text-sm text-muted-foreground mt-1">
                      L'employé sera automatiquement assigné à vous
                    </p>
                  )}
                  <div className="mt-3">
                    <Label htmlFor="manager_date_debut">Date de début d'affectation</Label>
                    <Input
                      id="manager_date_debut"
                      type="date"
                      value={formData.manager_date_debut}
                      onChange={e => handleChange("manager_date_debut", e.target.value)}
                    />
                    <p className="text-sm text-muted-foreground mt-1">
                      Par défaut, la date du jour sera utilisée.
                    </p>
                  </div>
                </div>
              )}
                      {/* Champ manager OPTIONNEL pour les managers (droits_id = 3) */}
              {formData.droits_id === 3 && !isManager && (
                <div>
                  <Label htmlFor="manager_id">Manager (optionnel)</Label>
                  <Select
                    value={formData.manager_id}
                    onValueChange={value => setFormData(prev => ({ ...prev, manager_id: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Aucun (manager autonome)" />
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
                  <p className="text-sm text-muted-foreground mt-1">
                    Un manager peut ne pas avoir de hiérarchie supérieure
                  </p>
                  {formData.manager_id && formData.manager_id !== "NO_MANAGER" && (
                    <div className="mt-3">
                      <Label htmlFor="manager_date_debut_optional">Date de début d'affectation</Label>
                      <Input
                        id="manager_date_debut_optional"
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
              {isSubmitting ? "Création en cours..." : "Créer l'employé"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
